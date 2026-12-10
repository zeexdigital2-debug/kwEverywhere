const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const AdminTeamUser = require('../models/AdminTeamUser');
const { getAdminCredentials } = require('./adminAuthController');

const ALLOWED_ROLES = ['admin', 'editor'];

function sanitizeTeamUser(user) {
  return {
    _id: user._id,
    username: user.username,
    name: user.name,
    role: user.role,
    active: user.active,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

exports.listTeamUsers = async (req, res) => {
  try {
    const users = await AdminTeamUser.find().select('-passwordHash').sort({ createdAt: -1 });
    return res.status(200).json({ success: true, users });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load team users.' });
  }
};

exports.createTeamUser = async (req, res) => {
  try {
    const { username, name, password, role } = req.body;

    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ success: false, message: 'Username is required.' });
    }

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required.' });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    const targetRole = role === undefined ? 'editor' : role;
    if (!ALLOWED_ROLES.includes(targetRole)) {
      return res.status(400).json({ success: false, message: 'Role must be admin or editor.' });
    }

    if (targetRole === 'admin' && !req.admin.isMaster) {
      return res.status(403).json({ success: false, message: 'Only the owner can create admin users.' });
    }

    const normalizedUsername = username.trim().toLowerCase();
    const masterCreds = await getAdminCredentials();
    if (normalizedUsername === masterCreds.username.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'Username cannot match the master admin username.' });
    }

    const existing = await AdminTeamUser.findOne({ username: normalizedUsername });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A team user with this username already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = new AdminTeamUser({
      username: normalizedUsername,
      name: name.trim(),
      passwordHash,
      role: targetRole,
      active: true
    });

    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Team user created successfully.',
      user: sanitizeTeamUser(user)
    });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(400).json({ success: false, message: 'A team user with this username already exists.' });
    }
    return res.status(500).json({ success: false, message: 'Failed to create team user.' });
  }
};

exports.updateTeamUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, active } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid team user ID.' });
    }

    const target = await AdminTeamUser.findById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Team user not found.' });
    }

    if (!req.admin.isMaster) {
      if (target.role !== 'editor') {
        return res.status(403).json({ success: false, message: 'Only the owner can manage admin users.' });
      }
      if (role !== undefined && role !== 'editor') {
        return res.status(403).json({ success: false, message: 'Only the owner can assign the admin role.' });
      }
    }

    if (req.admin.id && target._id.toString() === req.admin.id && active === false) {
      return res.status(400).json({ success: false, message: 'You cannot disable your own account.' });
    }

    if (name === undefined && role === undefined && active === undefined) {
      return res.status(400).json({ success: false, message: 'At least one of name, role, or active is required.' });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ success: false, message: 'Name cannot be empty.' });
      }
      target.name = name.trim();
    }

    if (role !== undefined) {
      if (!ALLOWED_ROLES.includes(role)) {
        return res.status(400).json({ success: false, message: 'Role must be admin or editor.' });
      }
      target.role = role;
    }

    if (active !== undefined) {
      if (typeof active !== 'boolean') {
        return res.status(400).json({ success: false, message: 'Active must be a boolean.' });
      }
      target.active = active;
    }

    await target.save();

    return res.status(200).json({
      success: true,
      message: 'Team user updated successfully.',
      user: sanitizeTeamUser(target)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update team user.' });
  }
};

exports.resetTeamUserPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid team user ID.' });
    }

    const target = await AdminTeamUser.findById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Team user not found.' });
    }

    if (!req.admin.isMaster && target.role !== 'editor') {
      return res.status(403).json({ success: false, message: 'Only the owner can reset passwords for admin users.' });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    }

    target.passwordHash = await bcrypt.hash(newPassword, 10);
    await target.save();

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};

exports.deleteTeamUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid team user ID.' });
    }

    const target = await AdminTeamUser.findById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Team user not found.' });
    }

    if (req.admin.id && target._id.toString() === req.admin.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
    }

    if (!req.admin.isMaster && target.role !== 'editor') {
      return res.status(403).json({ success: false, message: 'Only the owner can delete admin users.' });
    }

    await AdminTeamUser.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Team user deleted successfully.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete team user.' });
  }
};
