const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from the root directory
// Since the server runs from the server directory, we need to go up one level
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabaseUrl = process.env.SUPABASE_PROJECT_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Verify that the required environment variables are defined
if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
  console.error('Missing required Supabase environment variables:');
  console.error('SUPABASE_PROJECT_URL:', supabaseUrl ? '✓ Set' : '✗ Missing');
  console.error('SUPABASE_ANON_KEY:', supabaseAnonKey ? '✓ Set' : '✗ Missing');
  console.error('SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceRoleKey ? '✓ Set' : '✗ Missing');
  throw new Error('Missing required Supabase environment variables. Please check your .env file.');
}

// Client for public operations (using the anon key)
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client with service role key for privileged operations
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

/**
 * Function to create a Supabase client with a user's JWT token
 * This is necessary for RLS (Row Level Security) policies to work correctly
 * @param {string} userToken - The JWT token of the authenticated user
 * @returns {object} A Supabase client configured with the user's token
 */
const createUserClient = (userToken) => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${userToken}`
      }
    }
  });
};

module.exports = { supabase, supabaseAdmin, createUserClient };
