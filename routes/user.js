const express = require('express');
const userController = require('../controllers/user');
//Import the auth module and deconstruct it to get our verify method.
const { verify, isLoggedIn } = require("../auth");
//Google Login
const passport = require('passport');

const router = express.Router();

router.post("/check-email", userController.checkEmailExists);

router.post("/register", userController.registerUser);

router.post("/login", userController.loginUser);

/*
router.post("/details", verify, (req, res)=>{
    // Handler function has access to the request object.
    // Handler function should have access to "req.user" data if the the given token to the route is legitimate. This is possible because of the "next" function in the verify function found inside the "auth.js" file.
    // console.log("result from details route:")
    // console.log(req.user);

    userController.getProfile(req.user.id).then(resultFromController => res.send(resultFromController));
});
*/
// The "getProfile" controller method is passed as middleware, the controller will have access to the "req" and "res" objects.
// This will also make our code look cleaner and easier to read as our routes no longer deal with logic.
// All business logic will now be handled by the controller.
router.get("/details", verify, userController.getProfile);

//[SECTION] Google Login
//[SECTION] Route for initiating the Google OAuth consent screen
router.get('/google',
    // Uses the "authenticate" method of passport to verify the email credentials in Google's APIs
    passport.authenticate('google', {
        // Scopes that are allowed when retriving user data
        scope: ['email', 'profile'],
        // Allows the OAuth consent screen to be "prompted" when the route is accessed to select a new account every time the user tries to login.
        // Comment this out and access this route twice to see the difference
        // If removed, automatically redirects the user to "/google/success" route
        // If added, always returns the OAuth consent screen to allow the user to choose an account
        prompt : "select_account"
    }
));

//[SECTION] Route for callback URL for Google OAuth authentication
router.get('/google/callback',
    // If authentication is unsuccessful, redirect to "/users/failed" route
    passport.authenticate('google', {
        failureRedirect: '/users/failed',
    }),
    // If authentication is successful, redirect to "/users/success" route
    function (req, res) {
        res.redirect('/users/success')
    }
);

//[SECTION] Route for failed Google OAuth authentication
router.get("/failed", (req, res) => {
    console.log('User is not authenticated');
    res.send("Failed")
})

//[SECTION] Route for successful Google OAuth authentication
router.get("/success",isLoggedIn, (req, res) => {
    console.log('You are logged in');
    console.log(req.user);
    res.send(`Welcome ${req.user.displayName}`)
})

//[SECTION] Route for logging out of the application
// The logout route does only logs the user out of the application and destroys the session, but upon trying to access the "/google" route again, the user is no longer prompted to choose an email to login if the "prompt : "select_account" option is not added to the "/google" route. This is expected behaviour because the Google OAuth 2, already allows the user access to the "Course Booking API" because the user has been authorized to access the app.
// Navigate to the Google App Permissions to delete all connections with the app (https://myaccount.google.com/connections)
router.get("/logout", (req, res) => {
    // Destroys the session that stores the Google OAuth Client credentials
    // Allows for release of resources when the account information is no longer needed in the browser
    req.session.destroy((err) => {
        if (err) {
            console.log('Error while destroying session:', err);
        } else {
            req.logout(() => {
                console.log('You are logged out');
                // Redirects the page to "http://localhost:4000" route to visual redirection in frontend.
                // Can be replaced in the future with the "home" page route for the frontend.
                res.redirect('/');
            });
        }
    });
});

//[SECTION] Route for resetting the user password
// Update authMiddleware to our own auth module and use verify instead.
// Update resetPasswordController to userController, our own controller module instead.
// Change the route to put as this is an edit of a document.
router.put('/reset-password', verify, userController.resetPassword);

//[SECTION] Update user profile route
// Update authMiddleware.authenticateToken to our own auth module and use verify instead.
// Update profileController to userController, our own controller module instead.
router.put('/profile', verify, userController.updateProfile);

module.exports = router;