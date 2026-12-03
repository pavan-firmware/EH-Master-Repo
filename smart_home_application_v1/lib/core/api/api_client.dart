import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import '../config/app_config.dart';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final String? code;
  final Map<String, dynamic>? details;

  ApiException({
    required this.statusCode,
    required this.message,
    this.code,
    this.details,
  });

  @override
  String toString() =>
      'ApiException($statusCode): $message${code != null ? ' [$code]' : ''}';
}

/// Minimal API client with JWT injection and token refresh.
class ApiClient {
  String? _baseUrl;
  String get baseUrl => (_baseUrl != null && _baseUrl!.isNotEmpty) ? _baseUrl! : AppConfig.backendBaseUrl;
  set baseUrl(String url) => _baseUrl = url;

  final http.Client _client;

  /// Global token provider fallback for any unconfigured ApiClient instances
  static Future<String?> Function()? defaultTokenProvider;

  /// Global refresh callback fallback
  static Future<bool> Function()? defaultRefreshTokenProvider;

  /// Global session expired fallback
  static void Function()? defaultSessionExpiredHandler;

  /// Global shared client instance
  static ApiClient? sharedClient;

  /// Single-flight lock so concurrent 401 responses share one token refresh call.
  static Future<bool>? _inFlightRefresh;

  /// Callback to get the current access token
  Future<String?> Function()? getAccessToken;

  /// Callback to trigger a token refresh if we get a 401
  Future<bool> Function()? onRefreshToken;

  /// Callback if refresh fails (should trigger logout)
  void Function()? onSessionExpired;

  ApiClient({String? baseUrl, http.Client? client})
      : _client = client ?? http.Client() {
    _baseUrl = baseUrl;
  }

  Future<dynamic> get(String path) async {
    return _request('GET', path);
  }

  Future<dynamic> post(String path, {Map<String, dynamic>? body}) async {
    return _request('POST', path, body: body);
  }

  Future<dynamic> put(String path, {Map<String, dynamic>? body}) async {
    return _request('PUT', path, body: body);
  }

  Future<dynamic> patch(String path, {Map<String, dynamic>? body}) async {
    return _request('PATCH', path, body: body);
  }

  Future<dynamic> delete(String path, {Map<String, dynamic>? body}) async {
    return _request('DELETE', path, body: body);
  }

  Future<dynamic> _request(
    String method,
    String path, {
    Map<String, dynamic>? body,
    bool isRetry = false,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    String? token;
    if (getAccessToken != null) {
      token = await getAccessToken!();
    } else if (defaultTokenProvider != null) {
      token = await defaultTokenProvider!();
    }

    final headers = {
      'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };

    http.Response response;
    final timeoutDuration = path.startsWith('/api/v1/auth/')
        ? const Duration(seconds: 4)
        : const Duration(seconds: 8);

    try {
      if (method == 'POST') {
        response = await _client
            .post(
              uri,
              headers: headers,
              body: body != null ? jsonEncode(body) : null,
            )
            .timeout(timeoutDuration);
      } else if (method == 'PUT') {
        response = await _client
            .put(
              uri,
              headers: headers,
              body: body != null ? jsonEncode(body) : null,
            )
            .timeout(timeoutDuration);
      } else if (method == 'PATCH') {
        response = await _client
            .patch(
              uri,
              headers: headers,
              body: body != null ? jsonEncode(body) : null,
            )
            .timeout(timeoutDuration);
      } else if (method == 'DELETE') {
        response = await _client
            .delete(
              uri,
              headers: headers,
              body: body != null ? jsonEncode(body) : null,
            )
            .timeout(timeoutDuration);
      } else {
        response = await _client
            .get(uri, headers: headers)
            .timeout(timeoutDuration);
      }
    } on Exception catch (e) {
      throw ApiException(statusCode: 0, message: 'Backend server unreachable: $e');
    }

    final isAuthEndpoint = path.startsWith('/api/v1/auth/');
    final refreshFn = onRefreshToken ?? defaultRefreshTokenProvider;
    if (response.statusCode == 401 &&
        !isRetry &&
        !isAuthEndpoint &&
        refreshFn != null) {
      // Single-flight refresh for expired access token on authenticated endpoints
      final existing = _inFlightRefresh;
      final bool refreshSuccess;
      if (existing != null) {
        refreshSuccess = await existing;
      } else {
        final future = refreshFn().whenComplete(() => _inFlightRefresh = null);
        _inFlightRefresh = future;
        refreshSuccess = await future;
      }
      if (refreshSuccess) {
        // Retry the original request exactly once
        return _request(method, path, body: body, isRetry: true);
      } else {
        // Refresh failed
        (onSessionExpired ?? defaultSessionExpiredHandler)?.call();
        throw ApiException(statusCode: 401, message: 'Session expired');
      }
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (response.body.isEmpty) return null;
      try {
        final json = jsonDecode(response.body);
        if (json is Map<String, dynamic> && json.containsKey('data')) {
          return json['data'];
        }
        return json;
      } catch (_) {
        return response.body;
      }
    } else {
      String msg = 'API error';
      String? code;
      Map<String, dynamic>? details;

      try {
        final json = jsonDecode(response.body);
        if (json is Map<String, dynamic> && json['error'] != null) {
          msg = json['error']['message'] ?? msg;
          code = json['error']['code'];
          details = json['error']['details'];
        }
      } catch (_) {
        msg = response.body;
      }
      throw ApiException(
        statusCode: response.statusCode,
        message: msg,
        code: code,
        details: details,
      );
    }
  }
}
