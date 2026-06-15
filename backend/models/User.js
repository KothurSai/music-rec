const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ── Sub-schemas ──────────────────────────────────────────────
const MoodHistorySchema = new mongoose.Schema({
  mode: { type: String, enum: ['text', 'emotion', 'weather', 'combination'], required: true },
  mood: { type: String, required: true },
  score: { type: Number, min: 0, max: 1 },
  metadata: { type: mongoose.Schema.Types.Mixed }, // raw input context
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const SongFeedbackSchema = new mongoose.Schema({
  trackId: { type: String, required: true },
  trackName: { type: String },
  artist: { type: String },
  action: { type: String, enum: ['like', 'dislike'], required: true },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const PlaylistSchema = new mongoose.Schema({
  mood: { type: String, required: true },
  tracks: { type: [mongoose.Schema.Types.Mixed], default: [] },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const RefreshTokenSchema = new mongoose.Schema({
  token: { type: String, required: true },
  issuedAt: { type: Date, default: Date.now }
}, { _id: false });

// ── Main User Schema ─────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: 2,
    maxlength: 50
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email format']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 8,
    select: false // never return password by default
  },

  // ── Onboarding Preferences ──
  preferences: {
    languages: { type: [String], default: [] },   // e.g. ['en', 'hi', 'te']
    genres: { type: [String], default: [] },       // e.g. ['pop', 'rock', 'classical']
    onboardingComplete: { type: Boolean, default: false }
  },

  // ── Mood & Recommendation History ──
  moodHistory: { type: [MoodHistorySchema], default: [] },

  // ── Song Feedback ──
  songFeedback: { type: [SongFeedbackSchema], default: [] },
  likedItems: { type: [String], default: [] }, // trackIds
  dislikedItems: { type: [String], default: [] }, // trackIds

  // ── Playlists ──
  playlists: { type: [PlaylistSchema], default: [] },

  // ── Auth tokens ──
  refreshTokens: { type: [RefreshTokenSchema], default: [] },

  // ── Password Reset (basic structure) ──
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },

  // ── Flags ──
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ── Indexes ──────────────────────────────────────────────────
UserSchema.index({ 'moodHistory.timestamp': -1 });

// ── Hooks ────────────────────────────────────────────────────
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Instance Methods ─────────────────────────────────────────
UserSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

UserSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.__v;
  return obj;
};

// ── Feedback helpers ─────────────────────────────────────────
UserSchema.methods.getLikedTrackIds = function () {
  return this.songFeedback
    .filter(f => f.action === 'like')
    .map(f => f.trackId);
};

UserSchema.methods.getDislikedTrackIds = function () {
  return this.songFeedback
    .filter(f => f.action === 'dislike')
    .map(f => f.trackId);
};

// Get full track objects for liked songs (for similar songs feature)
UserSchema.methods.getLikedTracks = function () {
  return this.songFeedback
    .filter(f => f.action === 'like' && f.trackName && f.artist)
    .map(f => ({
      trackId: f.trackId,
      name: f.trackName,
      artist: f.artist
    }));
};

module.exports = mongoose.model('User', UserSchema);
