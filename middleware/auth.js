module.exports = (req, res, next) => {
    if (req.session && req.session.username) {
        next(); 
    }else {
            res.redirect("/login");
    }
    
};