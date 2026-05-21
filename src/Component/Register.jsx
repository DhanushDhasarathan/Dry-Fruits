import React, { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import emailjs from "@emailjs/browser";
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import Registerbg from "/images/Register.jpg";

const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

const Register = () => {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();

    if (!firstName || !lastName || !email || !password) {
      setMessage("Please fill all fields.");
      setMessageType("error");
      return;
    }

    if (!email.includes("@")) {
      setMessage("Invalid email address.");
      setMessageType("error");
      return;
    }

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      setMessageType("error");
      return;
    }

    if (!agreed) {
      setMessage("You must agree to the terms and privacy policy.");
      setMessageType("error");
      return;
    }

    const otp = generateOTP();
    setGeneratedOtp(otp);

    try {
      await emailjs.send(
        "service_a6grxsl",
        "template_gi7vneo", 
        {
          first_name: firstName,
          last_name: lastName,
          user_email: email,
          user_password: password,
          otp: otp,
        },
        "isAR5Sy8Y4PABFBmC" 
      );

      setOtpSent(true);
      setMessage(`OTP sent to ${email}`);
      setMessageType("success");
    } catch (error) {
      console.error("EmailJS error:", error);
      setMessage("Failed to send OTP. Please try again.");
      setMessageType("error");
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (enteredOtp !== generatedOtp) {
      setMessage("Incorrect OTP. Please try again.");
      setMessageType("error");
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        username: `${firstName} ${lastName}`,
        email: email,
        isVerified: true,
        createdAt: serverTimestamp(),
      });

      setMessage("Registration successful!");
      setMessageType("success");

      setTimeout(() => navigate("/login"), 1500);
    } catch (error) {
      let errorMsg = "Registration failed.";
      if (error.code === "auth/email-already-in-use") {
        errorMsg = "Email is already registered.";
      } else if (error.code === "auth/invalid-email") {
        errorMsg = "Invalid email format.";
      } else if (error.code === "auth/weak-password") {
        errorMsg = "Password should be at least 6 characters.";
      }
      setMessage(errorMsg);
      setMessageType("error");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white font-sans">
      <div className="flex max-w-6xl w-full h-[580px] p-2 bg-white rounded-xl border border-green-600 shadow-xl overflow-hidden">
        <div className="w-1/2 hidden md:block">
          <img
            src={Registerbg}
            alt="Register"
            className="h-full w-full object-cover rounded-3xl"
          />
        </div>

        <div className="w-full md:w-1/2 p-8 overflow-y-auto">
          <div className="mb-6">
            <img
              src="/images/Kavi_logo.png"
              alt="Logo"
              className="w-20 h-auto mb-2"
            />
            <h2 className="text-3xl font-bold text-green-700">Register</h2>
            <p className="text-sm text-gray-600">
              Fill in your information to create your account.
            </p>
          </div>

          {message && (
            <div
              className={`mb-4 p-3 rounded-md text-sm ${
                messageType === "error"
                  ? "bg-red-100 text-red-700 border border-red-300"
                  : "bg-green-100 text-green-700 border border-green-300"
              }`}
            >
              {message}
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-1/2 border border-green-400 rounded-md px-4 py-2"
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-1/2 border border-green-400 rounded-md px-4 py-2"
                  required
                />
              </div>

              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-green-400 rounded-md px-4 py-2"
                required
              />

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-green-400 rounded-md px-4 py-2"
                  required
                />
                <span
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 cursor-pointer"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={() => setAgreed(!agreed)}
                  className="accent-green-600 cursor-pointer"
                />
                <label className="text-sm">
                  I agree with{" "}
                  <a href="#" className="underline text-green-600 ">
                    Terms & Conditions
                  </a>{" "}
                  and{" "}
                  <a href="#" className="underline text-green-600">
                    Privacy Policy
                  </a>
                </label>
              </div>

              <button
                type="submit"
                className="cursor-pointer
                 w-full bg-green-600 text-white py-2 rounded-md font-semibold hover:bg-green-700"
              >
                Send OTP
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4 mt-4">
              <input
                type="text"
                placeholder="Enter OTP"
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value)}
                className="w-full border border-green-400 rounded-md px-4 py-2"
                required
              />
              <button
                type="submit"
                className="w-full bg-yellow-500 text-white py-2 rounded-md font-semibold hover:bg-yellow-600"
              >
                Verify OTP & Register
              </button>
            </form>
          )}

          <p className="text-sm mt-6 text-center">
            Already have an account?{" "}
            <a href="/login" className="text-green-600 underline">
              Log In
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
