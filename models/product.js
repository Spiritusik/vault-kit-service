const { supabase, supabaseAdmin } = require('../config/supabase');

class ProductModel {
    static tableName = 'products';
    
    static async getTableSchema() {
        try {
            const { data: schema, error } = await supabase
                .from(this.tableName)
                .select('*')
                .limit(0);
            
            if (error) {
                console.error('Schema fetch error:', error);
                throw new Error(`Failed to fetch products schema: ${error.message}`);
            }
            
            return schema;
        } catch (err) {
            console.error('Schema fetch exception:', err);
            throw err;
        }
    }
    
    static async findAll() {
        try {
            console.log('ProductModel.findAll: Attempting to fetch all products');
            const { data, error } = await supabase
                .from(this.tableName)
                .select('*');
            
            if (error) {
                console.error('Error in findAll:', error);
                throw new Error(`Error fetching products: ${error.message}`);
            }
            
            console.log(`ProductModel.findAll: Successfully fetched ${data?.length || 0} products`);
            return data || [];
        } catch (err) {
            console.error('Error in findAll:', err);
            throw err;
        }
    }
    
    static async findById(id, useAdmin = false) {
        try {
            console.log(`ProductModel.findById: Attempting to fetch product with id ${id}`);
            
            // Use admin client if requested (for webhook operations), otherwise use regular supabase
            const client = useAdmin ? supabaseAdmin : supabase;
            
            const { data, error } = await client
                .from(this.tableName)
                .select('*')
                .eq('id', id)
                .maybeSingle();
            
            if (error) {
                if (error.code === 'PGRST116') {
                    console.log(`ProductModel.findById: No product found with id ${id}`);
                    return null; // Record not found
                }
                console.error('Error in findById:', error);
                throw new Error(`Error fetching product: ${error.message}`);
            }
            
            if (!data) {
                console.log(`ProductModel.findById: No product found with id ${id}`);
                return null;
            }
            
            console.log(`ProductModel.findById: Successfully fetched product with id ${id}`);
            return data;
        } catch (err) {
            console.error('Error in findById:', err);
            throw err;
        }
    }
    
    static async create(productData) {
        try {
            console.log('ProductModel.create: Attempting to create product:', productData);
            
            // Use admin client to bypass RLS for product creation
            const { data: product, error } = await supabaseAdmin
                .from(this.tableName)
                .insert([productData])
                .select()
                .single();
            
            if (error) {
                console.error('Error in create:', error);
                throw new Error(`Error creating product: ${error.message}`);
            }
            
            console.log('ProductModel.create: Successfully created product:', product);
            return product;
        } catch (err) {
            console.error('Error in create:', err);
            throw err;
        }
    }
    
    static async update(id, productData) {
        try {
            console.log(`ProductModel.update: Attempting to update product ${id}:`, productData);
            
            const { data: product, error } = await supabaseAdmin
                .from(this.tableName)
                .update(productData)
                .eq('id', id)
                .select()
                .single();
            
            if (error) {
                console.error('Error in update:', error);
                throw new Error(`Error updating product: ${error.message}`);
            }
            
            console.log(`ProductModel.update: Successfully updated product ${id}`);
            return product;
        } catch (err) {
            console.error('Error in update:', err);
            throw err;
        }
    }
    
    static async delete(id) {
        try {
            console.log(`ProductModel.delete: Attempting to delete product ${id}`);
        
            const { error } = await supabaseAdmin
                .from(this.tableName)
                .delete()
                .eq('id', id);
        
            if (error) {
                console.error('Error in delete:', error);
                throw new Error(`Error deleting product: ${error.message}`);
            }
            
            console.log(`ProductModel.delete: Successfully deleted product ${id}`);
        } catch (err) {
            console.error('Error in delete:', err);
            throw err;
        }
    }
}

module.exports = ProductModel;
