const express = require("express");
const router = express.Router();
const userDao = require("../userDao");
const bcrypt = require('bcrypt');

const verifyLogin = require("../middleware/auth");

//check username exists
router.get("/check-username", async (req, res) => {
    const username = req.query.username;
    const exists = await userDao.exists(username);
    res.json({ exists });
});

// login name and password check
router.post("/login", async (req, res) => {
    const { username, password } = req.body;

    const user = await userDao.findByName(username);
    if (!user){
      return res.json({ success: false, message: "Invalid username or password" });
    }

    const pass = await bcrypt.compare(password, user.user_pass);
    if (!pass) {
      return res.json({ success: false, message: "Invalid username or password" });
    }

    //update session
    req.session.username = user.user_names;

    // manually save session before responding
    req.session.save(err => {
        if (err) {
            console.error("Session save error:", err);
            return res.json({ success: false, message: "Session error" });
        }
        res.json({ success: true });
    });
});

router.get("/logout", (req, res) => {
//destroy session and clear cookie
    req.session.destroy(err => {
        if (err) {
            console.error("Logout error:", err);
            return res.status(500).send("Error logging out");
        }
  
        res.clearCookie('connect.sid'); 
        res.redirect("/");
    });
});



router.get("/login", (req, res) => {
    res.render("login");
});


router.post("/register", async (req, res) => {
    const { username, password, password2, realname, birthdate, bio, avatar } = req.body;

    if (password !== password2) 
      return res.status(400).json({ error: "Passwords do not match" });

    const usernameExists = await userDao.exists(username);
    if (usernameExists) 
      return res.status(400).json({ error: "Username is already taken" });

    //hash and salt
    const hashedPassword = await bcrypt.hash(password, 10);

    await userDao.create({
        user_names: username,
        user_pass: hashedPassword,
        user_realname: realname,
        user_birth: birthdate,
        user_bio: bio,
        user_avatar: avatar
    });
    

    res.redirect("/");
});


router.post("/edit",verifyLogin, async (req, res) => {

    const { username, realname, birthdate, bio, avatar, password, password2 } = req.body;
    try {
        const user = await userDao.findByName(req.session.username);

        // if the username is changed, check if the new one is taken
        if (username !== user.user_names) {
            const exists = await userDao.exists(username);
            if (exists) {
                return res.json({ success: false, message: "Username already taken" });
            }
        }

        if (password !== password2) {
            return res.json({ success: false, message: "Passwords do not match" });
        }

        // update info(prevent unchanged fields)
        const updatedUser = {
            user_names: username||user.user_names,
            user_realname: realname||user.user_realname,
            user_birth: birthdate||user.user_birth,
            user_bio: bio||user.user_bio,
            user_avatar: avatar||user.user_avatar
        };

        if (password) {
            const hashed = await bcrypt.hash(password, 10);
            updatedUser.user_pass = hashed;
        }else {
            updatedUser.user_pass = user.user_pass;
        }

        await userDao.updateByName(req.session.username, updatedUser);

        // update session username
        req.session.username = username;

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

router.post("/delete",verifyLogin, async (req, res) => {

    try {
        //delete session and user account in db
        await userDao.deleteByName(req.session.username);
        
        req.session.destroy(err => {
            if (err) console.error(err);
        });

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

router.get("/", async (req, res) => {
    try {
        //for both logged in and out users
        const currentUsername = req.session.username || null;
        //data extaction and split them to different parts
        const rawArticles = await userDao.getAllArticles(currentUsername);
        const articles = rawArticles.map(article => {
            let imagesArray = [];
            const rawImageData = article.image;

            if (rawImageData) {
                try {
                    const parsed = JSON.parse(rawImageData);
                    //for multiple images
                    imagesArray = Array.isArray(parsed) ? parsed : [parsed];
                } catch (e) {
                    console.error("Image parse error:", e);
                }
            }

            return {
                ...article,
                images: imagesArray, // 必须叫 images，和模板对应
                content: article.content,
                title: article.title,
                author: article.author,
                date: article.date
            };
        });

        res.render("register", { allArticles: articles });
    } catch (err) {
        console.error("Home Page Error:", err);
    }
});








module.exports = router;
