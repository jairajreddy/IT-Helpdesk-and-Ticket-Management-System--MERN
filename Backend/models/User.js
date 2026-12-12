const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, minlength: 3, maxlength: 50 },
  employeeId: { type: String, trim: true, uppercase: true },
  technicianId: { type: String, trim: true, uppercase: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  mobile: { type: String, required: true, match: /^\d{10}$/ },
  department: { type: String, enum: ['Information Technology', 'Human Resources', 'Finance', 'Operations', 'Marketing', 'Administration', 'Other'] },
  specialization: { type: String, enum: ['Hardware Support', 'Software Support', 'Network Support', 'Security Support', 'General IT Support'] },
  passwordHash: { type: String, required: true },
  role: { type: String, required: true, enum: ['EMPLOYEE', 'TECHNICIAN'] },
  accountStatus: { type: String, enum: ['ACTIVE', 'BLOCKED', 'INACTIVE'], default: 'ACTIVE' },
  mustChangePassword: { type: Boolean, default: false }
}, { timestamps: true });

userSchema.index({ employeeId: 1 }, { unique: true, sparse: true });
userSchema.index({ technicianId: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, accountStatus: 1 });

module.exports = mongoose.model('User', userSchema);
