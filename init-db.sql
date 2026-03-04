DROP TABLE IF EXISTS like_articles;
DROP TABLE IF EXISTS comment_articles;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS users;

CREATE TABLE users(
    user_names varchar(50) NOT NULL,
    user_pass varchar(255) NOT NULL,
    user_realname varchar(50) NOT NULL,
    user_birth DATE NOT NULL,
    user_bio TEXT NOT NULL,
    user_avatar VARCHAR(255) NOT NULL,
    PRIMARY KEY (user_names)
);

CREATE TABLE articles(
    article_id INT AUTO_INCREMENT,
    article_title varchar(100) NOT NULL,
    article_content TEXT NOT NULL,
    article_author varchar(50) NOT NULL,
    article_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    article_image TEXT NULL,
    PRIMARY KEY (article_id),
    FOREIGN KEY (article_author) REFERENCES users(user_names) ON DELETE CASCADE
);

CREATE TABLE comment_articles(
    comment_id INT AUTO_INCREMENT,
    comment_parent_id INT DEFAULT NULL,
    comment_article_id INT NOT NULL,
    comment_author VARCHAR(50) NOT NULL,
    comment_content TEXT NOT NULL,
    comment_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (comment_id),
    FOREIGN KEY (comment_article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
    FOREIGN KEY (comment_author) REFERENCES users(user_names) ON DELETE CASCADE,
    FOREIGN KEY (comment_parent_id) REFERENCES comment_articles(comment_id) ON DELETE CASCADE
);

CREATE TABLE like_articles(
    like_id INT AUTO_INCREMENT,
    like_article_id INT NOT NULL,
    like_user VARCHAR(50) NOT NULL,
    like_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (like_id),
    FOREIGN KEY (like_article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
    FOREIGN KEY (like_user) REFERENCES users(user_names) ON DELETE CASCADE,
    UNIQUE KEY unique_like (like_user, like_article_id)
);


SELECT * FROM articles;
SELECT * FROM users;
SELECT * FROM comment_articles;
SELECT * FROM like_articles;