
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';

import { User } from '../models/index.js';
import { signToken } from '../utils/tokens.js';

// REGISTER A NEW USER
export async function register(req, res, next) {
  try {
    // 1. Get registration details from the request body
    const { name, username, email, password } = req.body;

    // 2. Validate required fields
    if (!name || !username || !email || !password) {
      return res.status(400).json({
        message: 'Name, username, email and password are required.'
      });
    }

    // 3. Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters.'
      });
    }

    // 4. Convert username and email to lowercase
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    // 5. Check whether email or username already exists
    const existingUser = await User.unscoped().findOne({
      where: {
        [Op.or]: [
          { email: normalizedEmail },
          { username: normalizedUsername }
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Email or username is already registered.'
      });
    }

    // 6. Hash the password before saving it
    const passwordHash = await bcrypt.hash(password, 12);

    // 7. Create the user in PostgreSQL
    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash
    });

    // 8. Generate JWT token
    const token = signToken(user.id);

    // 9. Fetch the user using the default scope.
    // The default scope excludes passwordHash.
    const safeUser = await User.findByPk(user.id);

    // 10. Send successful response
    return res.status(201).json({
      message: 'Registration successful.',
      user: safeUser,
      token
    });

  } catch (error) {
    next(error);
  }
}


// LOGIN EXISTING USER
export async function login(req, res, next) {
  try {
    // 1. Get login details
    const { email, password } = req.body;

    // 2. Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.'
      });
    }

    // 3. Find user using email
    // unscoped() includes passwordHash for password comparison
    const user = await User.unscoped().findOne({
      where: {
        email: String(email).trim().toLowerCase()
      }
    });

    // 4. Check user and password
    if (
      !user ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    // 5. Generate JWT token
    const token = signToken(user.id);

    // 6. Fetch safe user details without passwordHash
    const safeUser = await User.findByPk(user.id);

    // 7. Send successful response
    return res.status(200).json({
      message: 'Login successful.',
      user: safeUser,
      token
    });

  } catch (error) {
    next(error);
  }
}


// GET LOGGED-IN USER
export async function me(req, res) {
  return res.status(200).json({
    user: req.user
  });
}


// LOGOUT USER
export async function logout(req, res) {
  return res.status(200).json({
    message: 'Logged out successfully. Remove the token from client storage.'
  });
}
