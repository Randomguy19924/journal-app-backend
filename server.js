const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.log('❌ MongoDB Error:', err));

// ==================== SCHEMAS ====================

// User Schema
const userSchema = new mongoose.Schema({
    _id: String, // Using custom ID from Google/Guest
    name: String,
    email: String,
    picture: String,
    source: { type: String, enum: ['google', 'guest'] },
    createdAt: { type: Date, default: Date.now }
});

// Journal Schema
const journalSchema = new mongoose.Schema({
    _id: String,
    userId: String,
    name: String,
    createdAt: Date,
    members: [
        {
            id: String,
            name: String
        }
    ],
    entries: [
        {
            id: String,
            author: String,
            authorId: String,
            content: String,
            timestamp: Date
        }
    ]
});

// ==================== MODELS ====================
const User = mongoose.model('User', userSchema);
const Journal = mongoose.model('Journal', journalSchema);

// ==================== API ROUTES ====================

// 1. AUTH - Login/Register User
app.post('/api/auth/login', async (req, res) => {
    try {
        const { id, name, email, picture, source } = req.body;

        let user = await User.findById(id);

        if (!user) {
            // Create new user
            user = new User({
                _id: id,
                name,
                email,
                picture,
                source,
                createdAt: new Date()
            });
            await user.save();
            console.log(`✅ New user created: ${name}`);
        }

        res.json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                picture: user.picture,
                source: user.source
            }
        });
    } catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 2. GET ALL JOURNALS FOR A USER
app.get('/api/journals', async (req, res) => {
    try {
        const { userId } = req.query;

        if (!userId) {
            return res.status(400).json({ success: false, error: 'userId required' });
        }

        const journals = await Journal.find({ userId });

        res.json({
            success: true,
            journals: journals.map(j => ({
                id: j._id,
                name: j.name,
                createdAt: j.createdAt,
                members: j.members,
                entryCount: j.entries.length
            }))
        });
    } catch (error) {
        console.error('Get journals error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 3. GET SINGLE JOURNAL WITH ALL DATA
app.get('/api/journal/:journalId', async (req, res) => {
    try {
        const { journalId } = req.params;
        const { userId } = req.query;

        const journal = await Journal.findById(journalId);

        if (!journal) {
            return res.status(404).json({ success: false, error: 'Journal not found' });
        }

        // Security check: Only owner can access
        if (journal.userId !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized' });
        }

        res.json({ success: true, journal });
    } catch (error) {
        console.error('Get journal error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 4. CREATE NEW JOURNAL
app.post('/api/journal/create', async (req, res) => {
    try {
        const { userId, name, members } = req.body;

        const journalId = Date.now().toString();

        const journal = new Journal({
            _id: journalId,
            userId,
            name,
            createdAt: new Date(),
            members,
            entries: []
        });

        await journal.save();
        console.log(`✅ Journal created: ${name}`);

        res.status(201).json({
            success: true,
            journalId,
            journal
        });
    } catch (error) {
        console.error('Create journal error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 5. ADD ENTRY TO JOURNAL
app.post('/api/entry/add', async (req, res) => {
    try {
        const { journalId, userId, entry } = req.body;

        const journal = await Journal.findById(journalId);

        if (!journal) {
            return res.status(404).json({ success: false, error: 'Journal not found' });
        }

        // Security check
        if (journal.userId !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized' });
        }

        journal.entries.push(entry);
        await journal.save();

        console.log(`✅ Entry added to journal: ${journalId}`);

        res.status(201).json({
            success: true,
            entryId: entry.id
        });
    } catch (error) {
        console.error('Add entry error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 6. DELETE ENTRY
app.delete('/api/entry/:entryId', async (req, res) => {
    try {
        const { entryId } = req.params;
        const { journalId, userId } = req.query;

        const journal = await Journal.findById(journalId);

        if (!journal) {
            return res.status(404).json({ success: false, error: 'Journal not found' });
        }

        // Security check
        if (journal.userId !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized' });
        }

        journal.entries = journal.entries.filter(e => e.id !== entryId);
        await journal.save();

        console.log(`✅ Entry deleted: ${entryId}`);

        res.json({ success: true });
    } catch (error) {
        console.error('Delete entry error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 7. ADD MEMBER TO JOURNAL
app.post('/api/journal/member/add', async (req, res) => {
    try {
        const { journalId, userId, member } = req.body;

        const journal = await Journal.findById(journalId);

        if (!journal) {
            return res.status(404).json({ success: false, error: 'Journal not found' });
        }

        // Security check
        if (journal.userId !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized' });
        }

        journal.members.push(member);
        await journal.save();

        console.log(`✅ Member added to journal: ${journalId}`);

        res.status(201).json({ success: true });
    } catch (error) {
        console.error('Add member error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 8. DELETE JOURNAL
app.delete('/api/journal/:journalId', async (req, res) => {
    try {
        const { journalId } = req.params;
        const { userId } = req.query;

        const journal = await Journal.findById(journalId);

        if (!journal) {
            return res.status(404).json({ success: false, error: 'Journal not found' });
        }

        // Security check
        if (journal.userId !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized' });
        }

        await Journal.findByIdAndDelete(journalId);

        console.log(`✅ Journal deleted: ${journalId}`);

        res.json({ success: true });
    } catch (error) {
        console.error('Delete journal error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 9. GET JOURNAL STATS
app.get('/api/journal/:journalId/stats', async (req, res) => {
    try {
        const { journalId } = req.params;
        const { userId } = req.query;

        const journal = await Journal.findById(journalId);

        if (!journal) {
            return res.status(404).json({ success: false, error: 'Journal not found' });
        }

        // Security check
        if (journal.userId !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized' });
        }

        const entriesByMember = {};
        journal.entries.forEach(entry => {
            entriesByMember[entry.author] = (entriesByMember[entry.author] || 0) + 1;
        });

        res.json({
            success: true,
            stats: {
                totalEntries: journal.entries.length,
                totalMembers: journal.members.length,
                firstEntry: journal.entries[0]?.timestamp,
                lastEntry: journal.entries[journal.entries.length - 1]?.timestamp,
                entriesByMember
            }
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ==================== SERVER START ====================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log('\n');
    console.log('==================================================');
    console.log('Journal App - Backend Server');
    console.log('==================================================');
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`✅ MongoDB: ${process.env.MONGODB_URI}`);
    console.log('==================================================\n');
});