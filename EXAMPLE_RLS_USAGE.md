# RLS (Row Level Security) Implementation Guide

This guide shows how to use RLS with Supabase in the backend API.

## Flow: Route → Controller → Model

### 1. Route (routes/index.js)
```javascript
const { validateToken } = require('../middleware/auth');
const controllers = require('../controllers');

// The validateToken middleware extracts the token and adds it to req.token
router.get('/users', validateToken, controllers.getUsers);
router.get('/prompt/:id', validateToken, controllers.getPrompt);
```

### 2. Controller (controllers/index.js)
```javascript
const models = require('../models');

const getUsers = async (req, res) => {
  try {
    // Pass req.token to the model
    const users = await models.User.getAll(req.token);
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getPrompt = async (req, res) => {
  try {
    const { id } = req.params;
    // Pass req.token to the model
    const prompt = await models.Prompt.getById(id, req.token);
    res.json(prompt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getUsers,
  getPrompt,
};
```

### 3. Model (models/index.js or models/User.js)
```javascript
const { createUserClient } = require('../config/supabase');

const User = {
  async getAll(userToken) {
    // Create a user-specific Supabase client with the token
    const supabase = createUserClient(userToken);
    
    // Now RLS policies will be enforced based on the user's token
    const { data, error } = await supabase
      .from('users')
      .select('*');
    
    if (error) throw error;
    return data;
  },

  async getById(id, userToken) {
    const supabase = createUserClient(userToken);
    
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async create(userData, userToken) {
    const supabase = createUserClient(userToken);
    
    const { data, error } = await supabase
      .from('users')
      .insert(userData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

module.exports = User;
```

## Key Points

1. **Middleware** (`middleware/auth.js`): Extracts token from Authorization header and adds it to `req.token`
2. **Controller**: Receives `req.token` and passes it to model functions
3. **Model**: Uses `createUserClient(userToken)` to create a Supabase client that respects RLS policies
4. **RLS Policies**: Will now work correctly because Supabase knows which user is making the request

## Testing

When you make an API call:
- The token is extracted in the middleware
- The token is passed through: Route → Controller → Model
- The model creates a user-specific Supabase client
- RLS policies are enforced based on the authenticated user
