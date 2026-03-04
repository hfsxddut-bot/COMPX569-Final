const express = require("express");
const router = express.Router();
const userDao = require("../userDao");

const verifyLogin = require("../middleware/auth");
router.use(verifyLogin);

router.post("/articles/:id/comments", async (req, res) => {

    const articleId = req.params.id;        
    const { content, parentId } = req.body; 
    const username = req.session.username;    

    try {

        await userDao.createComment(articleId, username, content, parentId);
        res.json({ success: true });
    } catch (err) {
        console.error("Comment Error:", err);
        res.json({ success: false, message: "Server error" });
    }
});

router.delete('/comments/:id', async (req, res) => {

    const commentId = req.params.id;

    try {
        const comment = await userDao.getCommentDetail(commentId);
        if (!comment){
            return res.json({ success: false, message: "The comment does not exist" });
        }

            await userDao.deleteComment(commentId);
            res.json({ success: true });

    } catch (err) {
        res.status(500).json({ success: false });
    }
});


module.exports = router;