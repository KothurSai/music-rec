const mongoose = require('mongoose');

const CachedTrackSchema = new mongoose.Schema({
  trackId: { type: String, required: true },
  name: { type: String, required: true },
  artist: { type: String },
  album: { type: String },
  previewUrl: { type: String },
  imageUrl: { type: String },
  durationMs: { type: Number },
  popularity: { type: Number }
}, { _id: false });

const CacheSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    index: true
    // key format: `mood:${mood}:${genre}:${language}` or `playlist:${mood}`
  },
  tracks: { type: [CachedTrackSchema], default: [] },
  fetchedAt: { type: Date, default: Date.now },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h TTL
    index: { expires: 0 } // MongoDB TTL index
  },
  hitCount: { type: Number, default: 0 }
}, { timestamps: true });

// Update hitCount on read
CacheSchema.statics.getAndBump = async function (key) {
  const doc = await this.findOneAndUpdate(
    { key, expiresAt: { $gt: new Date() } },
    { $inc: { hitCount: 1 } },
    { new: true }
  );
  return doc;
};

CacheSchema.statics.upsert = async function (key, tracks) {
  return this.findOneAndUpdate(
    { key },
    {
      key,
      tracks,
      fetchedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    },
    { upsert: true, new: true }
  );
};

module.exports = mongoose.model('Cache', CacheSchema);
