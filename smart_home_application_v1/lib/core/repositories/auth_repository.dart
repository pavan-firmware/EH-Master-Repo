import 'dart:async';
import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../api/api_client.dart';

class UserProfile {
  final String id;
  final String email;
  final bool emailVerified;
  final String role;
  final String? fullName;

  UserProfile({
    required this.id,
    required this.email,
    required this.emailVerified,
    this.role = 'USER',
    this.fullName,
  });

  String get displayName {
    if (fullName != null && fullName!.trim().isNotEmpty) {
      return fullName!.trim();
    }
    return email.split('@').first;
  }

  bool get isAdmin =>
      role.toUpperCase() == 'ADMIN' ||
      role.toUpperCase() == 'SYSTEM_ADMIN' ||
      role.toUpperCase() == 'OWNER' ||
      role.toUpperCase() == 'SUPERADMIN';

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      id: json['id'] as String,
      email: json['email'] as String,
      emailVerified: json['emailVerified'] as bool? ?? false,
      role: json['role'] as String? ?? 'USER',
      fullName: json['fullName'] as String? ?? json['full_name'] as String? ?? json['name'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'email': email,
    'emailVerified': emailVerified,
    'role': role,
    if (fullName != null) 'fullName': fullName,
  };
}

class AuthRepository {
  final ApiClient _apiClient;
  ApiClient get apiClient => _apiClient;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  static const String _accessTokenKey = 'auth_access_token';
  static const String _refreshTokenKey = 'auth_refresh_token';
  static const String _userProfileKey = 'auth_user_profile';

  static AuthRepository? instance;

  String? _accessToken;
  String? _refreshToken;
  UserProfile? _currentUser;
  Completer<bool>? _refreshCompleter;
  Future<void>? _restoreFuture;

  AuthRepository(this._apiClient) {
    instance = this;
    _apiClient.getAccessToken = () async => _accessToken;
    _apiClient.onRefreshToken = () async => await refresh();
    ApiClient.defaultTokenProvider = () async => _accessToken;
    ApiClient.defaultRefreshTokenProvider = () async => await refresh();
    ApiClient.sharedClient = _apiClient;
  }

  String? get currentAccessToken => _accessToken;
  UserProfile? get currentUser => _currentUser;
  bool get isAuthenticated => (_accessToken != null && _accessToken!.isNotEmpty) || _currentUser != null;

  Future<void> restoreSession() {
    final existing = _restoreFuture;
    if (existing != null) return existing;
    final future = _restoreSessionImpl().whenComplete(() => _restoreFuture = null);
    _restoreFuture = future;
    return future;
  }

  Future<void> _restoreSessionImpl() async {
    String? access;
    String? refresh;
    String? userJsonStr;

    // 1. Read strictly from OS-encrypted FlutterSecureStorage
    try {
      access = await _storage.read(key: _accessTokenKey);
      refresh = await _storage.read(key: _refreshTokenKey);
      userJsonStr = await _storage.read(key: _userProfileKey);
    } catch (_) {}

    // 2. One-time migration from legacy SharedPreferences (and purge plaintext keys)
    try {
      final prefs = await SharedPreferences.getInstance();
      final legacyAccess = prefs.getString(_accessTokenKey);
      final legacyRefresh = prefs.getString(_refreshTokenKey);
      final legacyUser = prefs.getString(_userProfileKey);
      bool migrated = false;
      if ((access == null || access.isEmpty) && legacyAccess != null && legacyAccess.isNotEmpty) {
        access = legacyAccess;
        migrated = true;
      }
      if ((refresh == null || refresh.isEmpty) && legacyRefresh != null && legacyRefresh.isNotEmpty) {
        refresh = legacyRefresh;
        migrated = true;
      }
      if ((userJsonStr == null || userJsonStr.isEmpty) && legacyUser != null && legacyUser.isNotEmpty) {
        userJsonStr = legacyUser;
        migrated = true;
      }
      if (migrated) {
        try {
          if (access != null) await _storage.write(key: _accessTokenKey, value: access);
          if (refresh != null) await _storage.write(key: _refreshTokenKey, value: refresh);
          if (userJsonStr != null) await _storage.write(key: _userProfileKey, value: userJsonStr);
        } catch (_) {}
      }
      await prefs.remove(_accessTokenKey);
      await prefs.remove(_refreshTokenKey);
      await prefs.remove(_userProfileKey);
    } catch (_) {}

    if ((refresh == null || refresh.isEmpty) && (access == null || access.isEmpty) && userJsonStr == null) {
      return;
    }

    _accessToken = access;
    _refreshToken = refresh;
    ApiClient.defaultTokenProvider = () async => _accessToken;
    if (userJsonStr != null && userJsonStr.isNotEmpty) {
      try {
        _currentUser = UserProfile.fromJson(jsonDecode(userJsonStr));
      } catch (_) {}
    }

    // Attempt background token refresh asynchronously without blocking local startup
    if (_refreshToken != null && _refreshToken!.isNotEmpty && !_refreshToken!.startsWith('local_')) {
      refreshSession().then((ok) async {
        if (!ok) {
          await logout();
        }
      }).catchError((_) {});
    }
  }

  Future<void> login(String email, String password) async {
    final data = await _apiClient.post(
      '/api/v1/auth/login',
      body: {'email': email, 'password': password},
    );

    await _saveAuthData(data);
  }

  /// Direct Local/Offline Mode Access — creates/restores a local authenticated profile
  Future<void> register(String email, String password, {String? fullName}) async {
    final body = <String, dynamic>{
      'email': email,
      'password': password,
    };
    if (fullName != null && fullName.trim().isNotEmpty) {
      body['fullName'] = fullName.trim();
    }
    await _apiClient.post(
      '/api/v1/auth/register',
      body: body,
    );
  }

  Future<Map<String, dynamic>> requestPasswordReset(String email) async {
    final data = await _apiClient.post(
      '/api/v1/auth/forgot-password',
      body: {'email': email.trim()},
    );
    if (data is Map<String, dynamic>) return data;
    return const {};
  }

  Future<void> resetPassword({
    required String email,
    required String token,
    required String newPassword,
  }) async {
    await _apiClient.post(
      '/api/v1/auth/reset-password',
      body: {
        'email': email.trim(),
        'token': token.trim(),
        'newPassword': newPassword,
      },
    );
  }

  Future<bool> refreshSession() async {
    final existing = _refreshCompleter;
    if (existing != null) return existing.future;
    if (_refreshToken == null || _refreshToken!.isEmpty) return false;

    final completer = Completer<bool>();
    _refreshCompleter = completer;

    try {
      final data = await _apiClient.post(
        '/api/v1/auth/refresh',
        body: {'refreshToken': _refreshToken},
      );
      if (data != null && data is Map<String, dynamic>) {
        await _saveAuthData(data);
        completer.complete(true);
        return true;
      }
      completer.complete(false);
      return false;
    } on ApiException catch (e) {
      if (e.statusCode == 401 || e.statusCode == 403) {
        completer.complete(false);
        return false;
      }
      completer.complete(true); // Keep session on server-side temporary errors
      return true;
    } catch (_) {
      completer.complete(true); // Network offline, don't invalidate session
      return true;
    } finally {
      if (identical(_refreshCompleter, completer)) {
        _refreshCompleter = null;
      }
    }
  }

  Future<bool> refresh() async {
    final success = await refreshSession();
    if (!success) {
      await logout();
    }
    return success;
  }

  Future<void> logout() async {
    final tokenToRevoke = _refreshToken;

    // Immediately clear in-memory credentials
    _accessToken = null;
    _refreshToken = null;
    _currentUser = null;
    ApiClient.defaultTokenProvider = null;

    // Clean secure storage
    try {
      await _storage.delete(key: _accessTokenKey);
      await _storage.delete(key: _refreshTokenKey);
      await _storage.delete(key: _userProfileKey);
    } catch (_) {}

    // Clean shared preferences
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_accessTokenKey);
      await prefs.remove(_refreshTokenKey);
      await prefs.remove(_userProfileKey);
    } catch (_) {}

    // Best-effort backend token revocation
    if (tokenToRevoke != null && tokenToRevoke.isNotEmpty && !tokenToRevoke.startsWith('local_')) {
      try {
        await _apiClient.delete(
          '/api/v1/auth/logout',
          body: {'refreshToken': tokenToRevoke},
        );
      } catch (_) {}
    }
  }

  Future<UserProfile> updateProfile({
    String? fullName,
    String? timezone,
    String? phoneNumber,
    String? avatarUrl,
  }) async {
    final body = <String, dynamic>{};
    if (fullName != null) body['fullName'] = fullName;
    if (timezone != null) body['timezone'] = timezone;
    if (phoneNumber != null) body['phoneNumber'] = phoneNumber;
    if (avatarUrl != null) body['avatarUrl'] = avatarUrl;

    final data = await _apiClient.patch(
      '/api/v1/account/profile',
      body: body,
    );

    UserProfile updated;
    if (data is Map<String, dynamic>) {
      if (_currentUser != null) {
        final updatedFullName = data['fullName'] as String? ??
            data['full_name'] as String? ??
            data['name'] as String? ??
            fullName ??
            _currentUser!.fullName;
        updated = UserProfile(
          id: _currentUser!.id,
          email: _currentUser!.email,
          emailVerified: _currentUser!.emailVerified,
          role: _currentUser!.role,
          fullName: updatedFullName,
        );
      } else {
        updated = UserProfile.fromJson(data);
      }
    } else if (_currentUser != null) {
      updated = UserProfile(
        id: _currentUser!.id,
        email: _currentUser!.email,
        emailVerified: _currentUser!.emailVerified,
        role: _currentUser!.role,
        fullName: fullName ?? _currentUser!.fullName,
      );
    } else {
      throw ApiException(statusCode: 500, message: 'Invalid profile response');
    }

    _currentUser = updated;
    try {
      await _storage.write(
        key: _userProfileKey,
        value: jsonEncode(updated.toJson()),
      );
    } catch (_) {}

    return updated;
  }

  /// Syncs locally edited profile fields (e.g. from AccountProfilePage) into
  /// the cached [UserProfile] and secure storage without making an extra API call.
  Future<void> syncLocalUserProfile({String? fullName}) async {
    final current = _currentUser;
    if (current == null || fullName == null) return;
    final trimmed = fullName.trim();
    if (trimmed.isEmpty || trimmed == current.fullName) return;
    final updated = UserProfile(
      id: current.id,
      email: current.email,
      emailVerified: current.emailVerified,
      role: current.role,
      fullName: trimmed,
    );
    _currentUser = updated;
    try {
      await _storage.write(
        key: _userProfileKey,
        value: jsonEncode(updated.toJson()),
      );
    } catch (_) {}
  }

  Future<void> _saveAuthData(Map<String, dynamic> data) async {
    final accessToken = data['accessToken'] as String?;
    final refreshToken = data['refreshToken'] as String?;
    UserProfile? userProfile;
    if (data['user'] != null && data['user'] is Map<String, dynamic>) {
      userProfile = UserProfile.fromJson(data['user'] as Map<String, dynamic>);
    }

    if (accessToken == null || refreshToken == null || userProfile == null) {
      throw ApiException(
        statusCode: 500,
        message: 'Invalid auth payload received from server',
      );
    }

    // 1. Persist exclusively to OS-encrypted secure storage
    try {
      await _storage.write(key: _accessTokenKey, value: accessToken);
      await _storage.write(key: _refreshTokenKey, value: refreshToken);
      await _storage.write(
        key: _userProfileKey,
        value: jsonEncode(userProfile.toJson()),
      );
    } catch (_) {}

    // 2. Scrub any legacy SharedPreferences tokens
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_accessTokenKey);
      await prefs.remove(_refreshTokenKey);
      await prefs.remove(_userProfileKey);
    } catch (_) {}

    // 3. Commit to in-memory state
    _accessToken = accessToken;
    _refreshToken = refreshToken;
    _currentUser = userProfile;
    ApiClient.defaultTokenProvider = () async => _accessToken;
  }
}
