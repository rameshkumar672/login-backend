const axios = require("axios");

const sendLoginAttemptToThreatGuard = async ({
  email,
  password,
  status,
  ip
}) => {
  try {
    const response = await axios.post(
      "http://localhost:5000/api/protect/login-attempt",
      {
        email,
        password,
        status,
        ip
      },
      {
        headers: {
          "x-api-key": process.env.THREATGUARD_API_KEY
        }
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "ThreatGuard Error:",
      error.response?.data || error.message
    );
  }
};

module.exports = sendLoginAttemptToThreatGuard;