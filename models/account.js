const { supabase, supabaseAdmin, createUserClient } = require('../config/supabase');

class AccountModel {
    static tableName = 'accounts';
    
    static async getTableSchema() {
        try {
            const { data: schema, error } = await supabase
                .from(this.tableName)
                .select('*')
                .limit(0);
            
            if (error) {
                console.error('Schema fetch error:', error);
                throw new Error(`Failed to fetch accounts schema: ${error.message}`);
            }
            
            return schema;
        } catch (err) {
            console.error('Schema fetch exception:', err);
            throw err;
        }
    }
    
    static async findAll() {
        try {
            console.log('AccountModel.findAll: Attempting to fetch all accounts');
            const { data, error } = await supabase
                .from(this.tableName)
                .select('*');
            
            if (error) {
                console.error('Error in findAll:', error);
                throw new Error(`Error fetching accounts: ${error.message}`);
            }
            
            console.log(`AccountModel.findAll: Successfully fetched ${data?.length || 0} accounts`);
            return data || [];
        } catch (err) {
            console.error('Error in findAll:', err);
            throw err;
        }
    }
    
    static async findById(id, useAdmin = false) {
        try {
            console.log(`AccountModel.findById: Attempting to fetch account with id ${id}`);
            
            // Use admin client if requested (for webhooks), otherwise use regular supabase
            const client = useAdmin ? supabaseAdmin : supabase;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*')
                .eq('id', id)
                .single();
            
            if (error) {
                if (error.code === 'PGRST116') {
                    console.log(`AccountModel.findById: No account found with id ${id}`);
                    return null; // Record not found
                }
                console.error('Error in findById:', error);
                throw new Error(`Error fetching account: ${error.message}`);
            }
            
            console.log(`AccountModel.findById: Successfully fetched account with id ${id}`);
            return data;
        } catch (err) {
            console.error('Error in findById:', err);
            throw err;
        }
    }
    
    static async findByUserId(userId, userToken = null) {
        try {
            console.log(`AccountModel.findByUserId: Attempting to fetch account with user_id ${userId}`);
            
            // Use user client if token provided (for RLS), otherwise use admin
            const client = userToken ? createUserClient(userToken) : supabaseAdmin;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*')
                .eq('user_id', userId)
                .maybeSingle();
            
            if (error) {
                if (error.code === 'PGRST116') {
                    console.log(`AccountModel.findByUserId: No account found with user_id ${userId}`);
                    return null; // Record not found
                }
                console.error('Error in findByUserId:', error);
                throw new Error(`Error fetching account: ${error.message}`);
            }
            
            if (!data) {
                console.log(`AccountModel.findByUserId: No account found with user_id ${userId}`);
                return null;
            }
            
            console.log(`AccountModel.findByUserId: Successfully fetched account with user_id ${userId}`);
            return data;
        } catch (err) {
            console.error('Error in findByUserId:', err);
            throw err;
        }
    }
    
    static async findByStripeCustomerId(stripeCustomerId) {
        try {
            console.log(`AccountModel.findByStripeCustomerId: Attempting to fetch account with stripe_customer_id ${stripeCustomerId}`);
            
            // Use admin client to bypass RLS for webhook operations
            const { data, error } = await supabaseAdmin
                .from(this.tableName)
                .select('*')
                .eq('stripe_customer_id', stripeCustomerId)
                .maybeSingle();
            
            if (error) {
                console.error('Error in findByStripeCustomerId:', error);
                throw new Error(`Error fetching account: ${error.message}`);
            }
            
            if (!data) {
                console.log(`AccountModel.findByStripeCustomerId: No account found with stripe_customer_id ${stripeCustomerId}`);
                return null;
            }
            
            console.log(`AccountModel.findByStripeCustomerId: Successfully fetched account with stripe_customer_id ${stripeCustomerId}`);
            return data;
        } catch (err) {
            console.error('Error in findByStripeCustomerId:', err);
            throw err;
        }
    }
    
    static async create(accountData, userToken = null) {
        try {
            console.log('AccountModel.create: Attempting to create account:', accountData);
            
            // Use admin client to bypass RLS for account creation during signup
            // If userToken is provided, we could use createUserClient, but for signup
            // we use admin to ensure it works regardless of RLS policies
            const client = supabaseAdmin;
            
            const { data: account, error } = await client
                .from(this.tableName)
                .insert([accountData])
                .select()
                .single();
            
            if (error) {
                console.error('Error in create:', error);
                throw new Error(`Error creating account: ${error.message}`);
            }
            
            console.log('AccountModel.create: Successfully created account:', account);
            return account;
        } catch (err) {
            console.error('Error in create:', err);
            throw err;
        }
    }
    
    static async update(id, accountData, useAdmin = false) {
        try {
            console.log(`AccountModel.update: Attempting to update account ${id}:`, accountData);
            
            // Extract userToken from accountData if present (for RLS)
            const { userToken, ...updateData } = accountData;
            
            // Use admin client if requested (for webhooks), otherwise use user client if token provided, else regular supabase
            let client;
            if (useAdmin) {
                client = supabaseAdmin;
            } else if (userToken) {
                client = createUserClient(userToken);
            } else {
                client = supabase;
            }
            
            const { data: account, error } = await client
                .from(this.tableName)
                .update(updateData)
                .eq('id', id)
                .select()
                .maybeSingle();
            
            if (error) {
                console.error('Error in update:', error);
                throw new Error(`Error updating account: ${error.message}`);
            }
            
            if (!account) {
                console.log(`AccountModel.update: No account found with id ${id}`);
                return null; // Return null instead of throwing error
            }
            
            console.log(`AccountModel.update: Successfully updated account ${id}`);
            return account;
        } catch (err) {
            console.error('Error in update:', err);
            throw err;
        }
    }
    
    static async delete(id) {
        try {
            console.log(`AccountModel.delete: Attempting to delete account ${id}`);
        
            const { error } = await supabase
                .from(this.tableName)
                .delete()
                .eq('id', id);
        
            if (error) {
                console.error('Error in delete:', error);
                throw new Error(`Error deleting account: ${error.message}`);
            }
            
            console.log(`AccountModel.delete: Successfully deleted account ${id}`);
            return true;
        } catch (err) {
            console.error('Error in delete:', err);
            throw err;
        }
    }
}

module.exports = AccountModel;
