const Course = require("../models/Course");
//Import the User model
const User = require("../models/User");
const Enrollment= require("../models/Enrollment");
const { errorHandler } = require('../auth');

//[SECTION] Create a course
/*
    Steps: 
    1. Instantiate a new object using the Course model and the request body data
    2. Save the record in the database using the mongoose method "save"
    3. Use the "then" method to send a response back to the client appliction based on the result of the "save" method
*/
module.exports.addCourse = (req, res) => {

    // Creates a variable "newCourse" and instantiates a new "Course" object using the mongoose model
    // Uses the information from the request body to provide all the necessary information
    let newCourse = new Course({
        name : req.body.name,
        description : req.body.description,
        price : req.body.price
    });

    // Check if a course with the same name already exists in the database.
    Course.findOne({ name: req.body.name })
    .then(existingCourse => { 
        if (existingCourse) {

            // If a course with the same name exists, send a 409 (Conflict) status with "true".
            // Sent { message: 'Course already exists' }
            // Notice that we didn't response directly in string, instead we added an object with a value of a string. This is a proper response from API to Client. Direct string will only cause an error when connecting it to your frontend.
            // using res.send({ key: value }) is a common and appropriate way to structure a response from an API to the client. This approach allows you to send structured data back to the client in the form of a JSON object, where "key" represents a specific piece of data or a property, and "value" is the corresponding value associated with that key.
            return res.status(409).send({ message: 'Course already exists' });

        } else {

            // If no course with the same name exists, save the new course to the database.
            // Saves the created object to our database
            // Return is used here to end the controller function
            /*
                [SECTION] Use Promise.catch()
                - What is a promise? A Promise in JavaScript is like a "guarantee" that something will happen later, this can either be a success or a failure. 
                - Imagine a parcel delivery (Promise) - two things can happen, the parcel is delivered to you or the parcel is lost.
                - Let's discuss .then() and .catch() in handling errors.
            */
            return newCourse.save()
            /*
            Response Body: The response body is a JSON object containing key-value pairs. It can be:

            - success: true - sending a boolean value of true indicates that the course was added successfully.
            
            - message: A descriptive message indicating that the course was added successfully. This provides clear feedback to the client about the outcome of their request.

            - result: Additional details about the newly created course. Including the result of the creation operation in the response allows the client to immediately access information about the newly created resource without needing to make an additional request.
            */
            .then(result => res.status(201).send({ 
                success: true,
                message: 'Course added successfully', 
                result: result 
            }))
            // Error handling is done using .catch() to capture any errors that occur during an operation (like saving a course in a database).
            /*
            Use console.error() when:
                - To log errors for debugging or monitoring, especially in production
                - To capture extra details, like stack traces, that help developers fix issues.
                - To keep sensitive error information hidden from users.
            */
            /*
            .catch (err => {
                // will log the full error for debugging purposes
                console.error("Error occured while saving the course:", err)
                // status() - proper HTTP status code
                // send() - error sent to client to avoid exposing raw error details to clients for security and user experience
                res.status(500).send({
                    message: 'An error occurred while saving the course.',
                    errorCode: 'COURSE_SAVE_ERROR' 
                })
            }); // captures the error and takes action by sending it back to the client/Postman with the use of "res.send"
            */
            .catch(error => errorHandler(error, req, res)); // Use the errorHandler middleware
        }
    })
    .catch(error => errorHandler(error, req, res));

}

//[SECTION] Retrieve all courses
/*
    Steps: 
    1. Retrieve all courses using the mongoose "find" method
    2. Use the "then" method to send a response back to the client appliction based on the result of the "find" method
*/
module.exports.getAllCourses = (req, res) => {

    return Course.find({})
    .then(result => {

        if(result.length > 0) {

            //This provides the client with the requested data in a clear and structured manner so that they can immediately access the information without needing to make an additional request. So no need to add any more information.
            return res.status(200).send(result);

        } else {

            // Respond with a message indicating no courses were found.
            return res.status(404).send({ message: 'No courses found' });
        }
    })
    .catch(error => errorHandler(error, req, res));

};

//[SECTION] Retrieve all active courses
/*
    Steps: 
    1. Retrieve all courses using the mongoose "find" method with the "isActive" field values equal to "true"
    2. Use the "then" method to send a response back to the client appliction based on the result of the "find" method
*/
module.exports.getAllActive = (req, res) => {

    Course.find({ isActive: true })
    .then(result => {

        if (result.length > 0) {

            return res.status(200).send(result);

        } else {

            return res.status(200).send({ message: 'No active courses found' });
        }
    })
    .catch(error => errorHandler(error, req, res));

};

//[SECTION] Retrieve a specific course
/*
    Steps: 
    1. Retrieve a course using the mongoose "findById" method
    2. Use the "then" method to send a response back to the client appliction based on the result of the "find" method
*/
module.exports.getCourse = (req, res) => {

    // req.params.id is used to access the value of the id route parameter extracted from the URL. (/specific/:id)
    Course.findById(req.params.id)
    .then(course => {
        if(course) {

            return res.status(200).send(course);

        } else {

            return res.status(404).send({ message: 'Course not found' });
        }
    })
    .catch(err => err);
    
};

module.exports.updateCourse = (req, res)=>{

    let updatedCourse = {
        name: req.body.name,
        description: req.body.description,
        price: req.body.price
    }

    // findByIdandUpdate() finds the the document in the db and updates it automatically
    // req.body is used to retrieve data from the request body, commonly through form submission
    // req.params is used to retrieve data from the request parameters or the url
    // req.params.courseId - the id used as the reference to find the document in the db retrieved from the url
    // updatedCourse - the updates to be made in the document
    return Course.findByIdAndUpdate(req.params.courseId, updatedCourse)
    .then(course => {
        if (course) {

            res.status(200).send({ success: true, message: 'Course updated successfully' });

        } else {

            res.status(404).send({ message: 'Course not found' });

        }
    })
    .catch(error => errorHandler(error, req, res));
};

module.exports.archiveCourse = (req, res) => {

    let updateActiveField = {
        isActive: false
    }

    return Course.findByIdAndUpdate(req.params.courseId, updateActiveField)
    .then(course => {
        if (course) {
 
            if (!course.isActive) {
                return res.status(200).send({ 
                    message: 'Course already archived',
                    course: course
                });
            }

            return res.status(200).send({ 
                success: true, 
                message: 'Course archived successfully'
            });

        } else {

            return res.status(404).send({ message: 'Course not found' });
        }
    })
    .catch(error => errorHandler(error, req, res));
};

module.exports.activateCourse = (req, res) => {

    let updateActiveField = {
        isActive: true
    }
    
    return Course.findByIdAndUpdate(req.params.courseId, updateActiveField)
    .then(course => {
        if (course) {

            if (course.isActive) {
                return res.status(200).send({ 
                    message: 'Course already activated', 
                    course: course
                });
            }

            return res.status(200).send({
                success: true,
                message: 'Course activated successfully'
            });

        } else {

            return res.status(404).send({ message: 'Course not found' });
        }
    })
    .catch(error => errorHandler(error, req, res));
};

//[SECTION] Search course by name
// Update the function to arrow to unify our code formats
// Modify how we export our controllers
module.exports.searchCoursesByName = async (req, res) => {
    try {
        const { courseName } = req.body;
    
        // Use a regular expression to perform a case-insensitive search
        const courses = await Course.find({
        name: { $regex: courseName, $options: 'i' }
        });
    
        res.json(courses);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

//[SECTION] Get enrolled users via course ID
// Contextualize it to use our module export approach.
module.exports.getEmailsOfEnrolledUsers = async (req, res) => {

    const courseId = req.params.courseId;

    try {
        // Find enrollments by courseId
        const enrollments = await Enrollment.find({ 'enrolledCourses.courseId': courseId });
        
        if (!enrollments.length) {
            return res.status(404).json({ message: 'Course not found' });
        }
        
        // Get the userIds of enrolled users from the enrollments
        const userIds = enrollments.map(enrollment => enrollment.userId);
        // Find the users with matching userIds
        const enrolledUsers = await User.find({ _id: { $in: userIds } });
        // Extract the emails from the enrolled users
        const emails = enrolledUsers.map(user => user.email);
        
        res.status(200).json({ userEmails: emails });

    } catch (error) {

        res.status(500).json({ message: 'An error occurred while retrieving enrolled users' });
    }
};

/* ACTIVITY SOLUTION START */
exports.searchCoursesByPriceRange = async (req, res) => {

    try {

      const { minPrice, maxPrice } = req.body;
  
      // Find courses within the price range
      const courses = await Course.find({
        price: { $gte: minPrice, $lte: maxPrice }
      });
  
      res.status(200).json({ courses });

    } catch (error) {

      res.status(500).json({ error: 'An error occurred while searching for courses' });
    }
};
/* ACTIVITY SOLUTION END */