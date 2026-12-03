'use strict';

/**
 * EH Home — Phase 16 Home & Device Domain API Router
 *
 * Full lifecycle for Homes, Members, Invitations, Ownership, Floors, Rooms, and Devices.
 */

class HomeDeviceApiRouter {
  constructor({ homeService, floorService, roomService, deviceService, invitationService = null, homeAuthService = null }) {
    this.homeService = homeService;
    this.floorService = floorService;
    this.roomService = roomService;
    this.deviceService = deviceService;
    this.invitationService = invitationService;
    this.homeAuthService = homeAuthService;
  }

  async handle(method, path, body = {}, params = {}) {
    const actorUserId = params.userId || (params.actorContext ? params.actorContext.userId : null);

    try {
      // 1. Homes Collection
      if (method === 'GET' && path === '/api/v1/homes') {
        if (!actorUserId) {
          return { status: 401, body: { success: false, error: 'Authentication required' } };
        }
        const homes = await this.homeService.listHomesForUser(actorUserId);
        const enriched = homes.map(h => ({
          ...h,
          permissions: this.homeAuthService ? this.homeAuthService.getPermissionsForRole(h.role) : null
        }));
        return { status: 200, body: { success: true, data: enriched, total: enriched.length } };
      }

      if (method === 'POST' && path === '/api/v1/homes') {
        const ownerId = actorUserId;
        if (!ownerId) {
          return { status: 401, body: { success: false, error: 'Authentication required to create a home' } };
        }
        const home = await this.homeService.createHome({
          name: body.name,
          timezone: body.timezone || 'UTC',
          address: body.address || null,
          ownerId,
          actorUserId
        });
        return { status: 201, body: { success: true, data: home } };
      }

      // 2. Specific Home Operations (/api/v1/homes/:homeId)
      const singleHomeMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)$/);
      if (singleHomeMatch) {
        const homeId = singleHomeMatch[1];
        if (method === 'GET') {
          const home = await this.homeService.getHome(homeId);
          if (!home) return { status: 404, body: { success: false, error: `Home ${homeId} not found` } };
          const members = await this.homeService.getHomeMembers(homeId);
          const rooms = await this.roomService.listRooms(homeId);
          const devices = await this.deviceService.getDevicesSummaryForHome(homeId);
          const userMembership = members.find(m => m.userId === actorUserId);
          const role = userMembership ? userMembership.role : (home.owner_id === actorUserId ? 'OWNER' : 'VIEWER');
          const permissions = this.homeAuthService ? this.homeAuthService.getPermissionsForRole(role) : null;

          return {
            status: 200,
            body: {
              success: true,
              data: {
                ...home,
                role,
                permissions,
                memberCount: members.length,
                roomCount: rooms.length,
                deviceCount: devices.length
              }
            }
          };
        }

        if (method === 'PATCH') {
          const updated = await this.homeService.updateHome({
            homeId,
            name: body.name,
            timezone: body.timezone,
            address: body.address,
            actorUserId
          });
          return { status: 200, body: { success: true, data: updated } };
        }

        if (method === 'DELETE') {
          await this.homeService.deleteHome({ homeId, actorUserId });
          return { status: 200, body: { success: true, data: { deletedHomeId: homeId } } };
        }
      }

      // 3. Home Ownership & Leaving
      const transferMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/transfer-ownership$/);
      if (method === 'POST' && transferMatch) {
        const homeId = transferMatch[1];
        const newOwnerId = body.newOwnerId;
        if (!newOwnerId) throw new Error('newOwnerId is required');
        const updated = await this.homeService.transferOwnership({ homeId, newOwnerId, actorUserId });
        return { status: 200, body: { success: true, data: updated } };
      }

      const leaveMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/leave$/);
      if (method === 'POST' && leaveMatch) {
        const homeId = leaveMatch[1];
        await this.homeService.leaveHome({ homeId, userId: actorUserId });
        return { status: 200, body: { success: true, data: { message: `Left home ${homeId} successfully` } } };
      }

      // 4. Home Members
      const membersMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/members$/);
      if (membersMatch) {
        const homeId = membersMatch[1];
        if (method === 'GET') {
          const members = await this.homeService.getHomeMembers(homeId);
          return { status: 200, body: { success: true, data: members, total: members.length } };
        }
        if (method === 'POST') {
          const member = await this.homeService.addHomeMember({ ...body, homeId, actorUserId });
          return { status: 201, body: { success: true, data: member } };
        }
      }

      const memberRoleMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/members\/([^\/]+)\/role$/);
      if (method === 'PATCH' && memberRoleMatch) {
        const homeId = memberRoleMatch[1];
        const targetUserId = memberRoleMatch[2];
        const { role } = body;
        if (!role) throw new Error('Role is required');
        const updated = await this.homeService.updateHomeMemberRole({
          homeId,
          userId: targetUserId,
          newRole: role,
          actorUserId
        });
        return { status: 200, body: { success: true, data: updated } };
      }

      const memberRemoveMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/members\/([^\/]+)$/);
      if (method === 'DELETE' && memberRemoveMatch) {
        const homeId = memberRemoveMatch[1];
        const targetUserId = memberRemoveMatch[2];
        await this.homeService.removeHomeMember({ homeId, userId: targetUserId, actorUserId });
        return { status: 200, body: { success: true, data: { removedUserId: targetUserId } } };
      }

      // 5. Home Invitations
      const homeInvitesMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/invitations$/);
      if (homeInvitesMatch && this.invitationService) {
        const homeId = homeInvitesMatch[1];
        if (method === 'GET') {
          const invites = await this.invitationService.listPendingInvitationsForHome(homeId);
          return { status: 200, body: { success: true, data: invites, total: invites.length } };
        }
        if (method === 'POST') {
          const { email, role, customCode } = body;
          const invite = await this.invitationService.createInvitation({
            homeId,
            inviterUserId: actorUserId,
            inviteeEmail: email,
            role: role || 'MEMBER',
            customCode
          });
          return { status: 201, body: { success: true, data: invite } };
        }
      }

      const resendInviteMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/invitations\/([^\/]+)\/resend$/);
      if (method === 'POST' && resendInviteMatch && this.invitationService) {
        const homeId = resendInviteMatch[1];
        const inviteId = resendInviteMatch[2];
        const resent = await this.invitationService.resendInvitation({ homeId, inviteId, actorUserId });
        return { status: 200, body: { success: true, data: resent } };
      }

      const revokeInviteMatch = path.match(/^\/api\/v1\/homes\/([^\/]+)\/invitations\/([^\/]+)$/);
      if (method === 'DELETE' && revokeInviteMatch && this.invitationService) {
        const homeId = revokeInviteMatch[1];
        const inviteId = revokeInviteMatch[2];
        const revoked = await this.invitationService.revokeInvitation({ homeId, inviteId, actorUserId });
        return { status: 200, body: { success: true, data: revoked } };
      }

      // 6. Floors & Rooms
      if (method === 'GET' && path.startsWith('/api/v1/homes/') && path.endsWith('/floors')) {
        const homeId = path.replace('/api/v1/homes/', '').replace('/floors', '');
        const floors = await this.floorService.listFloors(homeId);
        return { status: 200, body: { success: true, data: floors, total: floors.length } };
      }

      if (method === 'POST' && path.startsWith('/api/v1/homes/') && path.endsWith('/floors')) {
        const homeId = path.replace('/api/v1/homes/', '').replace('/floors', '');
        const floor = await this.floorService.createFloor({ ...body, homeId });
        return { status: 201, body: { success: true, data: floor } };
      }

      if (method === 'GET' && path.startsWith('/api/v1/homes/') && path.endsWith('/rooms')) {
        const homeId = path.replace('/api/v1/homes/', '').replace('/rooms', '');
        const rooms = await this.roomService.listRooms(homeId);
        return { status: 200, body: { success: true, data: rooms, total: rooms.length } };
      }

      if (method === 'POST' && path.startsWith('/api/v1/homes/') && path.endsWith('/rooms')) {
        const homeId = path.replace('/api/v1/homes/', '').replace('/rooms', '');
        const room = await this.roomService.createRoom({ ...body, homeId });
        return { status: 201, body: { success: true, data: room } };
      }

      // 7. Devices
      if (method === 'GET' && path.startsWith('/api/v1/homes/') && path.endsWith('/devices')) {
        const homeId = path.replace('/api/v1/homes/', '').replace('/devices', '');
        const devices = await this.deviceService.getDevicesSummaryForHome(homeId);
        return { status: 200, body: { success: true, data: devices, total: devices.length } };
      }

      if (method === 'POST' && path === '/api/v1/devices/register') {
        const dev = await this.deviceService.registerDevice(body);
        return { status: 201, body: { success: true, data: dev } };
      }

      if (method === 'POST' && path.startsWith('/api/v1/devices/') && path.endsWith('/assign')) {
        const deviceId = path.replace('/api/v1/devices/', '').replace('/assign', '');
        const auth = await this.deviceService.assignDeviceToHome({ ...body, deviceId });
        return { status: 200, body: { success: true, data: auth } };
      }

      if (method === 'POST' && path.startsWith('/api/v1/devices/') && path.endsWith('/move')) {
        const deviceId = path.replace('/api/v1/devices/', '').replace('/move', '');
        let updated;
        if (body.newHomeId) {
          updated = await this.deviceService.moveDeviceToHome({ deviceId, newHomeId: body.newHomeId, newRoomId: body.newRoomId });
        } else {
          updated = await this.deviceService.moveDeviceToRoom({ deviceId, newRoomId: body.newRoomId });
        }
        return { status: 200, body: { success: true, data: updated } };
      }

      // Specific Room Operations (/api/v1/rooms/:roomId or /api/v1/homes/:homeId/rooms/:roomId)
      const singleRoomMatch = path.match(/^\/api\/v1\/rooms\/([^\/]+)$/) || path.match(/^\/api\/v1\/homes\/[^\/]+\/rooms\/([^\/]+)$/);
      if (singleRoomMatch) {
        const roomId = singleRoomMatch[1];
        if (method === 'PATCH') {
          const updated = await this.roomService.renameRoom({
            roomId,
            name: body.name || body.roomName,
            actorUserId
          });
          return { status: 200, body: { success: true, data: updated } };
        }
        if (method === 'DELETE') {
          const res = await this.roomService.deleteRoom({ roomId, actorUserId });
          return { status: 200, body: { success: true, data: res } };
        }
      }

      // Channel Rename & Config (/api/v1/devices/:deviceId/channels/:channelIndex)
      const channelRenameMatch = path.match(/^\/api\/v1\/devices\/([^\/]+)\/channels\/([0-9]+)$/);
      if (channelRenameMatch && (method === 'PATCH' || method === 'POST')) {
        const deviceId = channelRenameMatch[1];
        const channelIndex = parseInt(channelRenameMatch[2], 10);
        let updated;
        if (body.name || body.label || body.newName) {
          const newName = body.name || body.label || body.newName;
          updated = await this.deviceService.renameChannel({
            deviceId,
            channelIndex,
            newName,
            actorUserId
          });
        }
        if (body.config || body.channelConfig) {
          const auth = await this.deviceService.deviceRepo.getDeviceAuthorization(deviceId);
          const currentConfigs = { ...((auth && auth.channel_configs) || {}) };
          currentConfigs[channelIndex.toString()] = body.config || body.channelConfig;
          updated = await this.deviceService.deviceRepo.updateDeviceAuthorization(deviceId, {
            channelConfigs: currentConfigs
          });
        }
        return { status: 200, body: { success: true, data: updated } };
      }

      const channelsBatchMatch = path.match(/^\/api\/v1\/devices\/([^\/]+)\/channels$/);
      if (channelsBatchMatch && (method === 'PATCH' || method === 'POST')) {
        const deviceId = channelsBatchMatch[1];
        let updated;
        if (body.channelIndex && (body.name || body.label)) {
          updated = await this.deviceService.renameChannel({
            deviceId,
            channelIndex: parseInt(body.channelIndex, 10),
            newName: body.name || body.label,
            actorUserId
          });
        }
        if (body.channelLabels || body.channelConfigs) {
          const auth = await this.deviceService.deviceRepo.getDeviceAuthorization(deviceId);
          const currentLabels = (auth && auth.channel_labels) || {};
          const currentConfigs = (auth && auth.channel_configs) || {};
          const mergedLabels = body.channelLabels ? { ...currentLabels, ...body.channelLabels } : currentLabels;
          const mergedConfigs = body.channelConfigs ? { ...currentConfigs, ...body.channelConfigs } : currentConfigs;
          updated = await this.deviceService.deviceRepo.updateDeviceAuthorization(deviceId, {
            channelLabels: mergedLabels,
            channelConfigs: mergedConfigs
          });
        }
        return { status: 200, body: { success: true, data: updated } };
      }

      if (method === 'GET' && path.startsWith('/api/v1/devices/') && !path.includes('/', 17)) {
        const deviceId = path.replace('/api/v1/devices/', '');
        const summary = await this.deviceService.getResolvedDeviceSummary(deviceId);
        if (!summary) return { status: 404, body: { success: false, error: `Device ${deviceId} not found` } };
        return { status: 200, body: { success: true, data: summary } };
      }

      return { status: 404, body: { success: false, error: 'Not Found', path } };
    } catch (err) {
      return { status: 400, body: { success: false, error: err.message } };
    }
  }
}

module.exports = { HomeDeviceApiRouter };
