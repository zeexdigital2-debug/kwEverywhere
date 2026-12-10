const mongoose = require('mongoose');

const adminTeamUserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'editor'], default: 'editor', required: true },
  active: { type: Boolean, default: true },
  lastLoginAt: { type: Date, default: null }
}, {
  timestamps: true
});

module.exports = mongoose.models.AdminTeamUser || mongoose.model('AdminTeamUser', adminTeamUserSchema);
