//[SECTION] Dependencies and Modules
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const auth = require("../auth"); //don't forget to add this

//[SECTION] Check if the email already exists
/*
    Steps: 
    1. Use mongoose "find" method to find duplicate emails
    2. Use the "then" method to send a response back to the client appliction based on the result of the "find" method
*/
module.exports.checkEmailExists = (req, res) => {

    // Check if the email from the request body contains an "@" symbol.
    if (req.body.email.includes("@")) {

        // If it does, search the database for a user with that email.
        // The result is sent back to the client via the "then" method found in the route file
        return User.find({ email : req.body.email })
        .then(result => {

            // The "find" method returns a record if a match is found
            if (result.length > 0) {

                // If there is a duplicate email, send true with 409 http status back to the client
                // Respond with appropriate message based on the search result
                return res.status(409).send({ message: "Duplicate email found" });

            // No duplicate email found
            // The user is not yet registered in the database
            } else {

                // If there is no duplicate email, send false with 200 http status back to the client
                return res.status(200).send({ message: "No duplicate email found" });
            };
        })
        .catch(error => errorHandler(error, req, res));

    } else {

        // If the email does not contain an "@", send a 400 (Bad Request) status with "false" to indicate invalid input.
        res.status(400).send(false);
    }
};

//[SECTION] User Registration
module.exports.registerUser = (req, res) => {

    // Checks if the email is in the right format
    if (!req.body.email.includes("@")){
        return res.status(400).send({ message: 'Invalid email format' });
    }
    // Checks if the mobile number has the correct number of characters
    else if (req.body.mobileNo.length !== 11){
        return res.status(400).send({ message: 'Mobile number is invalid' });
    }
    // Checks if the password has atleast 8 characters
    else if (req.body.password.length < 8) {
        return res.status(400).send({ message: 'Password must be atleast 8 characters long' });
    // If all needed requirements are achieved
    } else {

        let newUser = new User({
            firstName : req.body.firstName,
            lastName : req.body.lastName,
            email : req.body.email,
            mobileNo : req.body.mobileNo,
            // 10 is the value provided as the number of "salt" rounds that the bcrypt algorithm will run in order to encrypt the password
            password : bcrypt.hashSync(req.body.password, 10)
        })

        return newUser.save()
        .then((result) => res.status(201).send({
            message: 'User registered successfully',
            user: result
        }))
        .catch(error => errorHandler(error, req, res));

    }
};

//[SECTION] User authentication
/*
    Steps:
    1. Check the database if the user email exists
    2. Compare the password provided in the login form with the password stored in the database
    3. Generate/return a JSON web token if the user is successfully logged in and return false if not
*/
module.exports.loginUser = (req, res) => {

    // Check if the email in the request body contains an "@" symbol.
    if (req.body.email.includes("@")) {

        // If it does, search the database for a user with that email.
        // The "findOne" method returns the first record in the collection that matches the search criteria
        // We use the "findOne" method instead of the "find" method which returns all records that match the search criteria
        return User.findOne({ email : req.body.email })
        .then(result => {

            // User does not exist
            if(result == null){

                return res.status(404).send({ message: 'No email found' });

            // User exists
            } else {

                // Creates the variable "isPasswordCorrect" to return the result of comparing the login form password and the database password
                // The "compareSync" method is used to compare a non encrypted password from the login form to the encrypted password retrieved from the database and returns "true" or "false" value depending on the result
                // A good coding practice for boolean variable/constants is to use the word "is" or "are" at the beginning in the form of is+Noun
                    //example. isSingle, isDone, isAdmin, areDone, etc..
                const isPasswordCorrect = bcrypt.compareSync(req.body.password, result.password);

                // If the passwords match/result of the above code is true
                if (isPasswordCorrect) {

                    // Generate an access token
                    // Uses the "createAccessToken" method defined in the "auth.js" file
                    // Returning an object back to the client application is common practice to ensure information is properly labeled and real world examples normally return more complex information represented by objects
                    return res.status(200).send({ 
                        message: 'User logged in successfully',
                        access : auth.createAccessToken(result)
                    })

                // Passwords do not match
                } else {

                    return res.status(401).send({ message: 'Incorrect email or password' });
                }
            }
        })
        .catch(error => errorHandler(error, req, res));

    } else {

        // If the email does not contain an "@", send a 400 (Bad Request) status with "false".
        return res.status(400).send({ message: 'Invalid email format' });
    }
}

/*
    Steps:
    1. Retrieve the user document using it's id
    2. Change the password to an empty string to hide the password
    3. Return the updated user record
*/
// The "getProfile" method now has access to the "req" and "res" objects because of the "next" function in the "verify" method.
module.exports.getProfile = (req,res) => {

    // The "return" keyword ensures the end of the getProfile method.
    // Since getProfile is now used as a middleware it should have access to "req.user" if the "verify" method is used before it.
    // Order of middlewares is important. This is because the "getProfile" method is the "next" function to the "verify" method, it receives the updated request with the user id from it.
    return User.findById(req.user.id)
    .then(user => {
        if(!user){
            
            return res.status(403).send({ message: 'User not found' });

        } else {

            user.password = "";
            return res.status(200).send(user);
        }  
    })
    .catch(error => errorHandler(error, req, res));

};

//[SECTION] Reset password
// Modify how we export our controllers
module.exports.resetPassword = async (req, res) => {

    try {

        // Add a console.log() to check if you can pass data properly from postman
        // console.log(req.body);

        // Add a console.log() to show req.user, our decoded token, does not contain userId property but instead id
        // console.log(req.user);

        const { newPassword } = req.body;

        // update userId to id because our version of req.user does not have userId property but id property instead.
        const { id } = req.user; // Extracting user ID from the authorization header

        // Hashing the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        // Update userId update to id
        // Updating the user's password in the database
        await User.findByIdAndUpdate(id, { password: hashedPassword });

        // Sending a success response
        res.status(200).json({ message: 'Password reset successfully' });

    } catch (error) {

        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
        
    }
};

//[SECTION] Update profile
// Update the function to arrow to unify our code formats
// Modify how we export our controllers
module.exports.updateProfile = async (req, res) => {

    try {

        // Add a console.log() to check if you can pass data properly from postman
        // console.log(req.body);

        // Add a console.log() to show req.user, our decoded token, does have id property
        // console.log(req.user);
            
        // Get the user ID from the authenticated token
        const userId = req.user.id;

        // Retrieve the updated profile information from the request body
        // Update the req.body to use mobileNo instead of mobileNumber to match our schema
        const { firstName, lastName, mobileNo } = req.body;

        // Update the user's profile in the database
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { firstName, lastName, mobileNo },
            { new: true }
        );

        res.send(updatedUser);

    } catch (error) {
        
        console.error(error);
        res.status(500).send({ message: 'Failed to update profile' });
    }
}