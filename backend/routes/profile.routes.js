const router = require("express").Router();

const db = require("../config/db");

const {
  verifyToken
} = require("../middleware/auth.middleware");


/* =========================================
   AUTHENTICATE ALL PROFILE REQUESTS
========================================= */

router.use(verifyToken());


/* =========================================
   GET CURRENT USER PROFILE
   GET /api/profile
========================================= */

router.get("/", (req, res) => {

  const sql = `
    SELECT
      id,
      name,
      pi_username,
      role,
      admin_level,
      vendor_status,
      business_name,
      profile_image
    FROM users
    WHERE id = ?
    LIMIT 1
  `;

  db.query(sql, [req.user.id], (err, rows) => {

    if (err) {

      console.error("Profile fetch error:", err);

      return res.status(500).json({
        success: false,
        message: "Could not load profile"
      });
    }

    if (!rows.length) {

      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.json({
      success: true,
      user: rows[0]
    });

  });

});


/* =========================================
   UPDATE CURRENT USER PROFILE
   PUT /api/profile
========================================= */

router.put("/", (req, res) => {

  const {
    name,
    profile_image
  } = req.body || {};


  /* VALIDATE FULL NAME */

  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 100
  ) {

    return res.status(400).json({
      success: false,
      message: "Enter a valid full name"
    });
  }


  const fields = ["name = ?"];

  const values = [name.trim()];


  /* VALIDATE PROFILE PICTURE */

  if (profile_image !== undefined) {

    if (profile_image !== null) {

      if (
        typeof profile_image !== "string" ||
        profile_image.length > 400000 ||
        !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(profile_image)
      ) {

        return res.status(400).json({
          success: false,
          message: "Invalid profile picture"
        });
      }

      const bytes = Buffer.from(
        profile_image.split(",")[1],
        "base64"
      );

      if (
        bytes.length < 4 ||
        bytes[0] !== 0xff ||
        bytes[1] !== 0xd8 ||
        bytes[2] !== 0xff
      ) {

        return res.status(400).json({
          success: false,
          message: "Invalid JPEG image"
        });
      }

    }

    fields.push("profile_image = ?");

    values.push(profile_image);

  }


  /* ONLY UPDATE THE LOGGED-IN USER */

  values.push(req.user.id);

  const sql = `
    UPDATE users
    SET ${fields.join(", ")}
    WHERE id = ?
  `;

  db.query(sql, values, (err) => {

    if (err) {

      console.error("Profile update error:", err);

      return res.status(500).json({
        success: false,
        message: "Could not update profile"
      });
    }

    return res.json({
      success: true,
      message: "Profile updated successfully"
    });

  });

});


module.exports = router;