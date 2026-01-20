const { supabase, supabaseAdmin, createUserClient } = require('../config/supabase');

class SubscriptionModel {
    static tableName = 'subscriptions';
    
    static async getTableSchema() {
        try {
            const { data: schema, error } = await supabase
                .from(this.tableName)
                .select('*')
                .limit(0);
            
            if (error) {
                console.error('Schema fetch error:', error);
                throw new Error(`Failed to fetch subscriptions schema: ${error.message}`);
            }
            
            return schema;
        } catch (err) {
            console.error('Schema fetch exception:', err);
            throw err;
        }
    }
    
    static async findAll(userToken = null) {
        try {
            console.log('SubscriptionModel.findAll: Attempting to fetch all subscriptions');
            
            // Use user client if token provided (for RLS), otherwise use admin
            const client = userToken ? createUserClient(userToken) : supabase;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*');
            
            if (error) {
                console.error('Error in findAll:', error);
                throw new Error(`Error fetching subscriptions: ${error.message}`);
            }
            
            console.log(`SubscriptionModel.findAll: Successfully fetched ${data?.length || 0} subscriptions`);
            return data || [];
        } catch (err) {
            console.error('Error in findAll:', err);
            throw err;
        }
    }
    
    static async findById(id, userToken = null) {
        try {
            console.log(`SubscriptionModel.findById: Attempting to fetch subscription with id ${id}`);
            
            // Use admin client for webhook operations (when no token), otherwise use user client
            const client = userToken ? createUserClient(userToken) : supabaseAdmin;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*')
                .eq('id', id)
                .maybeSingle();
            
            if (error) {
                if (error.code === 'PGRST116') {
                    console.log(`SubscriptionModel.findById: No subscription found with id ${id}`);
                    return null; // Record not found
                }
                console.error('Error in findById:', error);
                throw new Error(`Error fetching subscription: ${error.message}`);
            }
            
            if (!data) {
                console.log(`SubscriptionModel.findById: No subscription found with id ${id}`);
                return null;
            }
            
            console.log(`SubscriptionModel.findById: Successfully fetched subscription with id ${id}`);
            return data;
        } catch (err) {
            console.error('Error in findById:', err);
            throw err;
        }
    }
    
    static async findByStripeSubscriptionId(stripeSubscriptionId, userToken = null) {
        try {
            console.log(`SubscriptionModel.findByStripeSubscriptionId: Attempting to fetch subscription with stripe_subscription_id ${stripeSubscriptionId}`);
            
            // Use admin client to bypass RLS for webhook operations
            const client = supabaseAdmin;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*')
                .eq('stripe_subscription_id', stripeSubscriptionId)
                .maybeSingle();
            
            if (error) {
                if (error.code === 'PGRST116') {
                    console.log(`SubscriptionModel.findByStripeSubscriptionId: No subscription found with stripe_subscription_id ${stripeSubscriptionId}`);
                    return null; // Record not found
                }
                console.error('Error in findByStripeSubscriptionId:', error);
                throw new Error(`Error fetching subscription: ${error.message}`);
            }
            
            console.log(`SubscriptionModel.findByStripeSubscriptionId: Successfully fetched subscription with stripe_subscription_id ${stripeSubscriptionId}`);
            return data;
        } catch (err) {
            console.error('Error in findByStripeSubscriptionId:', err);
            throw err;
        }
    }
    
    static async findByAccountId(accountId, userToken = null) {
        try {
            console.log(`SubscriptionModel.findByAccountId: Attempting to fetch subscription with account_id ${accountId}`);
            
            // Use admin client to bypass RLS for webhook operations
            const client = supabaseAdmin;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*')
                .eq('account_id', accountId)
                .maybeSingle(); // Use maybeSingle to return null if not found
            
            if (error) {
                console.error('Error in findByAccountId:', error);
                throw new Error(`Error fetching subscription: ${error.message}`);
            }
            
            console.log(`SubscriptionModel.findByAccountId: Successfully fetched subscription with account_id ${accountId}`);
            return data || null;
        } catch (err) {
            console.error('Error in findByAccountId:', err);
            throw err;
        }
    }
    
    static async create(subscriptionData, userToken = null) {
        try {
            console.log('SubscriptionModel.create: Attempting to create subscription:', subscriptionData);
            
            // Use admin client to bypass RLS for subscription creation
            // If userToken is provided, we could use createUserClient, but for consistency
            // we use admin to ensure it works regardless of RLS policies
            const client = supabaseAdmin;
            
            const { data: subscription, error } = await client
                .from(this.tableName)
                .insert([subscriptionData])
                .select()
                .single();
            
            if (error) {
                console.error('Error in create:', error);
                throw new Error(`Error creating subscription: ${error.message}`);
            }
            
            console.log('SubscriptionModel.create: Successfully created subscription:', subscription);
            return subscription;
        } catch (err) {
            console.error('Error in create:', err);
            throw err;
        }
    }
    
    static async update(id, subscriptionData, userToken = null) {
        try {
            console.log(`SubscriptionModel.update: Attempting to update subscription ${id}:`, subscriptionData);
            
            // Use admin client to bypass RLS for subscription updates
            const client = supabaseAdmin;
            
            const { data: subscription, error } = await client
                .from(this.tableName)
                .update(subscriptionData)
                .eq('id', id)
                .select()
                .single();
            
            if (error) {
                console.error('Error in update:', error);
                throw new Error(`Error updating subscription: ${error.message}`);
            }
            
            if (!subscription) {
                throw new Error(`Subscription with id ${id} not found`);
            }
            
            console.log(`SubscriptionModel.update: Successfully updated subscription ${id}`);
            return subscription;
        } catch (err) {
            console.error('Error in update:', err);
            throw err;
        }
    }
    
    static async delete(id, userToken = null) {
        try {
            console.log(`SubscriptionModel.delete: Attempting to delete subscription ${id}`);
        
            // Use admin client to bypass RLS for subscription deletion
            const client = supabaseAdmin;
        
            const { error } = await client
                .from(this.tableName)
                .delete()
                .eq('id', id);
        
            if (error) {
                console.error('Error in delete:', error);
                throw new Error(`Error deleting subscription: ${error.message}`);
            }
            
            console.log(`SubscriptionModel.delete: Successfully deleted subscription ${id}`);
            return true;
        } catch (err) {
            console.error('Error in delete:', err);
            throw err;
        }
    }
}

module.exports = SubscriptionModel;
