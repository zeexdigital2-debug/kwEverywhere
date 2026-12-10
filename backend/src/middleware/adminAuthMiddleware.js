const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../config/env');
const AdminTeamUser = require('../models/AdminTeamUser');

const adminAuthMiddleware = async (req, res, next) => {
  let token = null;

  // Check httpOnly cookie first
  if (req.cookies && req.cookies.admin_token) {
    token = req.cookies.admin_token;
  }
  // Fallback to Authorization: Bearer <token>
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No admin authentication token provided.'
    });
  }

  try {
    const decoded = jwt.verify(token, env.ADMIN_JWT_SECRET);
    if (!decoded || decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Admin privileges required.'
      });
    }

    const isMaster = decoded.isMaster === true || (decoded.isMaster === undefined && !decoded.id);

    if (isMaster) {
      req.admin = {
        username: decoded.username,
        name: decoded.name || 'Owner',
        role: 'admin',
        access: decoded.access || 'owner',
        isMaster: true
      };
      return next();
    }

    if (!decoded.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired admin session. Please log in again.'
      });
    }

    const teamUser = await AdminTeamUser.findById(decoded.id).select('-passwordHash');
    if (!teamUser || !teamUser.active) {
      return res.status(401).json({
        success: false,
        message: 'Admin account is inactive or no longer exists.'
      });
    }

    req.admin = {
      id: teamUser._id.toString(),
      username: teamUser.username,
      name: teamUser.name,
      role: 'admin',
      access: teamUser.role,
      isMaster: false
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired admin session. Please log in again.'
    });
  }
};

const requireFullAccess = (req, res, next) => {
  if (!req.admin) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Admin authentication required.'
    });
  }

  if (req.admin.access !== 'owner' && req.admin.access !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Full admin access required.'
    });
  }

  return next();
};

adminAuthMiddleware.requireFullAccess = requireFullAccess;

module.exports = adminAuthMiddleware;
