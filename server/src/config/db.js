import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

export async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (error) {
    if (!uri.includes('127.0.0.1') && !uri.includes('localhost')) throw error;
    console.log('Local MongoDB unavailable; starting an embedded development database...');
    const memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    global.__campusbiteMemoryServer = memory;
    console.log('Embedded MongoDB connected');
  }
}
