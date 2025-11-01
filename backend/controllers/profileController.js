const User = require('../models/user');

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const u = user.toObject();
    if (u.avatarUrl && u.avatarUrl.startsWith('/')) {
      const base = `${req.protocol}://${req.get('host')}`;
      u.avatarUrl = `${base}${u.avatarUrl}`;
    }
  // include isAdmin explicitly (default false if missing)
  res.json({ ...u, isAdmin: !!u.isAdmin });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Update name if provided
    if (typeof name === 'string') user.name = name.trim();

    // Update email if provided and different
    if (typeof email === 'string' && email.trim()) {
      const newEmail = email.trim().toLowerCase();
      // basic email format check
      const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
      if (!emailRegex.test(newEmail)) return res.status(400).json({ message: 'Invalid email format' });
      if (newEmail !== user.email) {
        const exists = await User.findOne({ email: newEmail });
        if (exists && String(exists._id) !== String(user._id)) return res.status(400).json({ message: 'Email already in use' });
        user.email = newEmail;
      }
    }

    await user.save();
    let avatar = user.avatarUrl;
    if (avatar && avatar.startsWith('/')) {
      const base = `${req.protocol}://${req.get('host')}`;
      avatar = `${base}${avatar}`;
    }
    res.json({ ok: true, user: { email: user.email, name: user.name, avatarUrl: avatar, isAdmin: !!user.isAdmin } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const rel = `/uploads/${req.file.filename}`;
    user.avatarUrl = rel;
    await user.save();
    const base = `${req.protocol}://${req.get('host')}`;
    res.json({ ok: true, avatarUrl: `${base}${rel}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
