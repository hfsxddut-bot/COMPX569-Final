// userDao.js
const pool = require("./db.js");

module.exports = {
    //for accounts related db operations-----------------------------------------------
  async exists(username) {
    let conn;
    try {
      conn = await pool.getConnection();
      const rows = await conn.query(
        "SELECT 1 FROM users WHERE user_names = ?",
        [username]
      );
      return rows.length > 0; 
    }catch (err) {
        console.error("Error in exist:", err);
        throw err; 
    } finally {
      if (conn) conn.release();
    }
  },

    async findByName(username) {
    let conn;
    try {
      conn = await pool.getConnection();
      const rows = await conn.query(
        "SELECT * FROM users WHERE user_names = ?",
        [username]
      );

      if (rows.length === 0) {
        return null;
      }
      
      return rows[0]; 
    }catch (err) {
        console.error("Error in findbyname:", err);
        throw err; 
    }
    finally {
      if (conn) conn.release();
    }
  },

  async create(user) {
    let conn;
    const { user_names, user_pass, user_realname, user_birth, user_bio,user_avatar } = user;
    try {
      conn = await pool.getConnection();
      await conn.query(
        "INSERT INTO users(user_names, user_pass, user_realname, user_birth, user_bio,user_avatar) VALUES (?, ?, ?, ?, ?,?)",
        [user_names, user_pass, user_realname, user_birth, user_bio,user_avatar]
      );
    }catch (err) {
        console.error("Error in create user:", err);
        throw err; 
    } 
    finally {
      if (conn) conn.release();
    }
    
  },

  async updateByName(oldName, user) {
    let conn;
    try {
        conn = await pool.getConnection();
        const fields = [];
        const values = [];

        for (const key in user) {
            fields.push(`${key} = ?`);
            values.push(user[key]);
        }

        values.push(oldName);

        await conn.query(
            `UPDATE users SET ${fields.join(", ")} WHERE user_names = ?`,
            values
        );
    }catch (err) {
        console.error("Error in update account:", err);
        throw err; 
    }
    finally {
        if (conn) conn.release();
    }
},

async deleteByName(username) {
    let conn;
    try {
        conn = await pool.getConnection();
        await conn.query("DELETE FROM users WHERE user_names = ?", [username]);
    } catch (err) {
        console.error("Error in delete:", err);
        throw err; 
    }finally {
        if (conn) conn.release();
    } 
},

//for articles related db operations-----------------------------------------------
async createArticle(title, content, username, imageUrl) {
let conn;
    try {
        conn = await pool.getConnection();
        await conn.query(
            "INSERT INTO articles (article_title, article_content, article_author, article_image) VALUES (?, ?, ?, ?)",
            [title, content, username, imageUrl]
);
    } catch (err) {
        console.error("Error in create article:", err);
        throw err; 
    }finally {
        if (conn) conn.release();
    } 
},

async getArticlesByUser(username) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query(

            "SELECT article_id AS id, article_title AS title, article_content AS content, article_image AS image, DATE_FORMAT(article_created_at, '%Y-%m-%d %H:%i:%s') AS date FROM articles WHERE article_author = ? ORDER BY article_created_at DESC",
            [username]
        );
        return rows;
    } catch (err) {
        console.error("Error fetching user articles:", err);
        throw err;
    } finally {
        if (conn) conn.release();
    }
},

async deleteArticle(articleId, username) {
    let conn;
    try {
        conn = await pool.getConnection();
 
        await conn.query("DELETE FROM articles WHERE article_id = ? AND article_author = ?", 
            [articleId, username]);
    } finally {
        if (conn) conn.release();
    }
},

async updateArticle(articleId, title, content, username, finalImagesJson) {
    let conn;
    try {
        conn = await pool.getConnection();
        await conn.query(
            "UPDATE articles SET article_title = ?, article_content = ?, article_image = ? WHERE article_id = ? AND article_author = ?",
            [title, content, finalImagesJson, articleId, username]
        );
    } finally {
        if (conn) conn.release();
    }
},

async getAllArticles(currentUsername = null) {
    let conn;
    try {
        conn = await pool.getConnection();
        const sql = 
            `SELECT 
                article_id AS id, 
                article_title AS title, 
                article_content AS content, 
                article_author AS author, 
                article_image AS image,
                DATE_FORMAT(article_created_at, '%Y-%m-%d %H:%i:%s') AS date,
                (SELECT COUNT(*) FROM like_articles WHERE like_article_id = articles.article_id) AS totalLikes,
                (SELECT COUNT(*) FROM like_articles WHERE like_article_id = articles.article_id AND like_user = ?) AS hasLiked
             FROM articles 
             ORDER BY article_id DESC`;
    
            const rows= await conn.query(sql, [currentUsername]);
        return rows;
    } finally {
        if (conn) conn.release();
    }
},

// for likes related db operations-----------------------------------------------
async toggleLike(username, articleId) {

    let conn;
    try {
         conn = await pool.getConnection();

        const deleteResult = await conn.query(
            "DELETE FROM like_articles WHERE like_user = ? AND like_article_id = ?",
        [username, articleId]
        );

        if (deleteResult.affectedRows > 0) {
        return { liked: false }; 
        } else {

        await conn.query(
            "INSERT INTO like_articles (like_user, like_article_id) VALUES (?, ?)",
            [username, articleId]
        );
        return { liked: true };
        }
    }catch (err) {
        console.error("Error in toggleLike:", err);
        throw err;      
    }finally {
        if (conn) conn.release();
    }
},


async getLikeCount(articleId) {
    let conn;
    try {
    conn = await pool.getConnection();
    const rows = await conn.query(
        "SELECT COUNT(*) as total FROM like_articles WHERE like_article_id = ?",
        [articleId]
    );
    return rows[0].total;
}catch (err) {
    console.error("Error in getLikeCount:", err);
    throw err;
}
 finally {
    if (conn) conn.release();
}
},

// for comments related db operations-----------------------------------------------
async createComment(articleId, username, content, parentId) {
    let conn;
    try {
        conn = await pool.getConnection();
        await conn.query(
            "INSERT INTO comment_articles (comment_article_id, comment_author, comment_content, comment_parent_id) VALUES (?, ?, ?, ?)",
            [articleId, username, content, parentId || null]
        );
    }catch (err) {
        console.error("Error in createComment:", err);
        throw err;
    }
    finally {
        if (conn) conn.release();
    }
},



async getCommentsByArticle(articleId) {
    let conn;
    try {
        conn = await pool.getConnection();
        
        const sql = `
            SELECT 
                comment_id, 
                comment_author AS user_names, 
                comment_content, 
                comment_parent_id,
                DATE_FORMAT(comment_created_at, '%Y-%m-%d %H:%i') as date 
            FROM comment_articles 
            WHERE comment_article_id = ? 
            ORDER BY comment_created_at ASC
        `;
        const rows = await conn.query(sql, [articleId]);
        return rows;
    } catch (err) {
        console.error("Error:", err);
        throw err;
    } finally {
        if (conn) conn.release();
    }
},


  async getCommentDetail(commentId) {
    let conn;
    try {
      conn = await pool.getConnection();

      const sql =`
        SELECT 
          c.comment_author AS comment_author, 
          a.article_author AS article_author
        FROM comment_articles c
        JOIN articles a ON c.comment_article_id = a.article_id
        WHERE c.comment_id = ?`;

      const rows = await conn.query(sql, [commentId]);
      return rows.length > 0 ? rows[0] : null;
    } catch (err) {
      console.error("Error:", err);
      throw err;
    } finally {
      if (conn) conn.release();
    }
  },


async deleteComment(commentId) {
    let conn;
    try {
        conn = await pool.getConnection();

        await conn.query( "DELETE FROM comment_articles WHERE comment_id = ?", 
            [commentId]);

    } catch (err) {
        console.error("Error:", err);
        throw err;
    } finally {
        if (conn) conn.release();
    }
}

};



