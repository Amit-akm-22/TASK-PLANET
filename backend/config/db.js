const dns = require('dns');
const mongoose = require('mongoose');

/**
 * Establishes connection to MongoDB (Atlas or local MongoDB instance).
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  mongoose.set('strictQuery', true);

  // If Node's c-ares DNS only points to loopback on Windows, SRV lookups can hang/refuse; switch before connecting.
  if (
    uri.startsWith('mongodb+srv://') &&
    dns.getServers().every((server) => server === '127.0.0.1' || server === '::1')
  ) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  try {
    return await mongoose.connect(uri, {
      autoIndex: true,
    });
  } catch (error) {
    const isSrvLookupError =
      uri.startsWith('mongodb+srv://') &&
      (error?.syscall === 'querySrv' || /querySrv/i.test(error?.message || ''));

    if (!isSrvLookupError) {
      throw error;
    }

    await mongoose.disconnect().catch(() => {});
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    return mongoose.connect(uri, {
      autoIndex: true,
    });
  }
}

module.exports = connectDB;
