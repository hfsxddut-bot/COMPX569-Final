const express = require("express");
const router = express.Router();
const userDao = require("../userDao");
const multer = require("multer");
const path = require("path");
const fs = require('fs');

//security middleware 
const verifyLogin = require("../middleware/auth");
router.use(verifyLogin);

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "public/images/");
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

router.get("/dashboard", async (req, res) => {


        try {
        const username = req.session.username;

        //get user info and articles for dashboard display
        const user = await userDao.findByName(username);
        const rawMyArticles = await userDao.getArticlesByUser(username);
        const rawAllArticles = await userDao.getAllArticles(username);
        
        //convert to 2026-02-03T00:00:00.000Z or it will show exact time
        const dateObj = new Date(user.user_birth);
        formattedBirthdate = dateObj.toISOString().split('T')[0];

        // 1. my articles processing
        const myArticlesProcessed = rawMyArticles.map(article => {
            let imagesArray = [];
            if (article.image) {
                try {

                    const parsed = JSON.parse(article.image);
                    imagesArray = Array.isArray(parsed) ? parsed : [parsed];
                } catch (e) {
                    console.error("Image parse error:", e);
                }
            }
            return {
                ...article,
                images: imagesArray
            };
        });

        // 2. process communuty articles with comments and images
        //use Promise.all to handle async operations inside map
        const allArticlesProcessed = await Promise.all(rawAllArticles.map(async (article) => {
            
            // A. pics
            let imagesArray = [];
            if (article.image) {
                try {
                    const parsed = JSON.parse(article.image);
                    imagesArray = Array.isArray(parsed) ? parsed : [parsed];
                } catch (e) {
                     console.error("Image parse error:", e);
                }
            }

            // B. process comments------------------------------------------------------
            const allComments = await userDao.getCommentsByArticle(article.id);

            // C.prepare an Object for all comments
            const commentMap = {};

            // D. give all comments bags.  commentMap[10]={10.comments, replies: []}
            allComments.forEach(c => {
                commentMap[c.comment_id] = { ...c, replies: [] };
            });
            
            // E. nested comments
            const nestedComments = [];
            // F. foreach all comments, put them into their parents' replies or top-level array
            allComments.forEach(c => {
                if (c.comment_parent_id && commentMap[c.comment_parent_id]) {
                    // has parent comment
                    commentMap[c.comment_parent_id].replies.push(commentMap[c.comment_id]);
                } else if (!c.comment_parent_id) {
                    // top-level comment
                    nestedComments.push(commentMap[c.comment_id]);
                }
            });

            // G. return splited data
            return {
                ...article,
                images: imagesArray,
                comments: nestedComments,
                commentCount: allComments.length
            };
        }));

        // 3. send all data to dashboard
        res.render("dashboard", { 
            // user info
            username: user.user_names,
            realname: user.user_realname,
            birthdate: formattedBirthdate,
            bio: user.user_bio,
            avatar: "/public/avatars/" + user.user_avatar,
            
            // articles
            myArticles: myArticlesProcessed, 
            allArticles: allArticlesProcessed 
        });

    } catch (err) {
        console.error("Dashboard Processing Error:", err);
        res.status(500).send("server error");
    }
});




router.post("/articles", upload.array("image"), async (req, res) => {


    try {
        const { title, content } = req.body;
        const username = req.session.username;
        //if no images, set null
        let imagesData = null; 

        if (req.files && req.files.length > 0) {
            const imagePaths = req.files.map(file => file.filename);//only sned file names to db
            imagesData = JSON.stringify(imagePaths); 
        }

    
        await userDao.createArticle(title, content, username, imagesData);
        
        res.json({ success: true });
    } catch (err) {
        console.error("Publish Error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});


router.post("/toggle-like", async (req, res) => {

    const { articleId } = req.body;
    const username = req.session.username;

    try {
        const result = await userDao.toggleLike(username, articleId);
        const total = await userDao.getLikeCount(articleId);
    res.json({ success: true, liked: result.liked, total: Number(total) });//return total as number 
    } catch (err) {
        console.error(err);
        res.json({ success: false });
    }
});


router.post("/delete-article/:id", async (req, res) => {
    const articleId = req.params.id;
    const username = req.session.username;
    try {
        // 1. match aticle and user
        const articles = await userDao.getArticlesByUser(username);
        const targetArticle = articles.find(a => a.id == articleId);
        if (!targetArticle) {
            return res.json({ success: false, message: "Article not found or unauthorized" });
        }
        // 2. delete associated images from disk
        if (targetArticle && targetArticle.image) {
            let images = [];
            try {
                images = JSON.parse(targetArticle.image);
            } catch (e) {
                error("Image parse error:", e);
            }

            // for each image, delete from disk
            images.forEach(imgName => {

                const filePath = path.join(__dirname, '../public/images', imgName);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log("Deleted file:", imgName);
                }
            });
        }
        // 3. delete article from db
        await userDao.deleteArticle(articleId, username);
        res.json({ success: true });
    } catch (err) {
        res.json({ success: false, message: "Delete failed" });
    }
});


router.post('/edit-article/:id', upload.array('image'), async (req, res) => {


    try {
        const articleId = req.params.id;
        const { title, content } = req.body;
        const username = req.session.username; 
        
        //no images to delete by default
        const imagesToDelete = JSON.parse(req.body.imagesToDelete || "[]");

        // 2. target article ownership check
        const articles = await userDao.getArticlesByUser(username); 
        const targetArticle = articles.find(a => a.id == articleId);
        
        if (!targetArticle) {
            return res.json({ success: false, message: "Article not found" });
        }
        
        //process current images(wait for joining with new uploads and deleting selected ones)
        let currentImages = [];

        try {
            currentImages = JSON.parse(targetArticle.image || "[]");
        } catch (e) {
            error("Image parse error:", e);
        }

        // 3. delete selected images

        imagesToDelete.forEach(imgName => {
            console.log("Deleting image:", imgName);
            const filePath = path.join(__dirname, '../public/images', imgName);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath); 
            }
            currentImages = currentImages.filter(name => name !== imgName);//delete from currentImages array if name matches
        });

        // 4. join old and new images
        if (req.files && req.files.length > 0) {
            const newImageNames = req.files.map(f => f.filename);
            currentImages = [...currentImages, ...newImageNames];
        }

        // 5. update article in db
        await userDao.updateArticle(
            articleId, 
            title, 
            content, 
            username, 
            JSON.stringify(currentImages) 
        );

        res.json({ success: true });
    } catch (err) {
        console.error("Update error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
});



module.exports = router;