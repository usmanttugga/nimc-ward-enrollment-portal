import * as functions from 'firebase-functions';
import './lib/firebase'; // ensure firebase-admin is initialized
import app from './app';

export const api = functions.https.onRequest(app);
