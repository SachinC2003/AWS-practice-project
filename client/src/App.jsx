import React, { useEffect, useState } from "react";

function App() {
  const [authMode, setAuthMode] = useState("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [photo, setPhoto] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "/api";

  useEffect(() => {
    if (!photo) {
      setPhotoUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(photo);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function handlePhotoChange(event) {
    const selectedPhoto = event.target.files?.[0] ?? null;
    setError("");

    if (
      selectedPhoto &&
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        selectedPhoto.type,
      )
    ) {
      setPhoto(null);
      setError("Choose a JPEG, PNG, WebP or GIF image.");
      event.target.value = "";
      return;
    }

    if (selectedPhoto && selectedPhoto.size > 5 * 1024 * 1024) {
      setPhoto(null);
      setError("Your profile picture must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setPhoto(selectedPhoto);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (authMode === "register" && !photo) {
      setError("Add a profile picture to continue.");
      return;
    }

    setIsSubmitting(true);

    try {
      const isRegistration = authMode === "register";
      const body = isRegistration
        ? new FormData(event.currentTarget)
        : JSON.stringify({ username: username.trim(), password });
      const response = await fetch(
        `${apiBaseUrl}/auth/${isRegistration ? "register" : "login"}`,
        {
          method: "POST",
          headers: isRegistration
            ? undefined
            : { "Content-Type": "application/json" },
          body,
        },
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to sign in. Please try again.");
      }

      if (
        typeof result.token !== "string" ||
        typeof result.user?.username !== "string" ||
        typeof result.user?.profileImageUrl !== "string"
      ) {
        throw new Error("The server returned an incomplete account profile.");
      }

      setToken(result.token);
      setProfile(result.user);
      setUsername(result.user.username);
      setPassword("");
    } catch (requestError) {
      setError(
        requestError instanceof TypeError
          ? "Could not reach the server. Check your connection and try again."
          : requestError.message,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSignOut() {
    setProfile(null);
    setToken("");
    setUsername("");
    setPassword("");
    setPhoto(null);
    setError("");
  }

  if (profile && token) {
    return (
      <main className="app-shell dashboard-shell">
        <header className="topbar">
          <a className="brand" href="#" aria-label="Orbit home">
            <span className="brand-mark">o</span>
            <span>orbit</span>
          </a>
          <button className="text-button" onClick={handleSignOut}>
            Sign out <span aria-hidden="true">↗</span>
          </button>
        </header>

        <section className="dashboard-content" aria-labelledby="dashboard-title">
          <p className="eyebrow">YOUR SPACE</p>
          <h1 id="dashboard-title">You’re signed in.</h1>
          <p className="page-intro">
            Your profile is ready. Here’s the information you shared.
          </p>

          <article className="profile-card">
            <div className="profile-heading">
              <img
                className="profile-avatar"
                src={profile.profileImageUrl}
                alt={`${profile.username}'s profile`}
              />
              <div>
                <p className="eyebrow">PROFILE</p>
                <h2>{profile.username}</h2>
                <p className="profile-caption">Your Orbit account</p>
              </div>
              <span className="status-pill">
                <span className="status-dot" />
                Active
              </span>
            </div>

            <div className="card-divider" />

            <div className="detail-row">
              <div>
                <p className="detail-label">Username</p>
                <p className="detail-value">{profile.username}</p>
              </div>
              <span className="detail-icon" aria-hidden="true">
                @
              </span>
            </div>
            <div className="detail-row">
              <div>
                <p className="detail-label">Password</p>
                <p className="detail-value password-value">
                  <span aria-label="Password hidden">••••••••••••</span>
                  <span className="password-note">Kept private for your security</span>
                </p>
              </div>
              <span className="detail-icon" aria-hidden="true">
                ✳
              </span>
            </div>
            <div className="detail-row">
              <div>
                <p className="detail-label">Profile picture</p>
                <p className="detail-value">Uploaded successfully</p>
              </div>
              <span className="detail-icon" aria-hidden="true">
                ✓
              </span>
            </div>
          </article>
          <p className="dashboard-footnote">
            Your password is stored as a secure hash and is never returned by
            the server.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell login-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Orbit home">
          <span className="brand-mark">o</span>
          <span>orbit</span>
        </a>
        <p className="topbar-note">
          {authMode === "register" ? "Already have an account?" : "New around here?"}{" "}
          <button
            className="mode-link"
            onClick={() => {
              setAuthMode(authMode === "register" ? "login" : "register");
              setError("");
            }}
            type="button"
          >
            {authMode === "register" ? "Sign in" : "Create an account"}
          </button>
        </p>
      </header>

      <section className="login-layout" aria-labelledby="login-title">
        <div className="welcome-panel">
          <div className="welcome-copy">
            <p className="eyebrow">A LITTLE SPACE, JUST FOR YOU</p>
            <h1>
              Your world,
              <br />
              <span>in one place.</span>
            </h1>
            <p>
              {authMode === "register"
                ? "Create your account to see your personal dashboard. Your next chapter starts right here."
                : "Sign in to see your personal dashboard. Your next chapter starts right here."}
            </p>
          </div>
          <div className="orbit-art" aria-hidden="true">
            <span className="orbit-ring orbit-ring-one" />
            <span className="orbit-ring orbit-ring-two" />
            <span className="orbit-ring orbit-ring-three" />
            <span className="orbit-planet" />
            <span className="orbit-spark spark-one">✦</span>
            <span className="orbit-spark spark-two">✳</span>
          </div>
          <p className="welcome-footer">A calmer corner of the internet.</p>
        </div>

        <div className="form-panel">
          <div className="form-heading">
            <p className="eyebrow">
              {authMode === "register" ? "GET STARTED" : "WELCOME BACK"}
            </p>
            <h2 id="login-title">
              {authMode === "register" ? "Create your account" : "Sign in to Orbit"}
            </h2>
            <p>
              {authMode === "register"
                ? "Add your details to set up your Orbit profile."
                : "Enter your details below to continue."}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="username">
              Username
            </label>
            <input
              autoComplete="username"
              id="username"
              name="username"
              onChange={(event) => setUsername(event.target.value)}
              placeholder="e.g. alexmorgan"
              required
              value={username}
            />

            <div className="label-line">
              <label className="field-label" htmlFor="password">
                Password
              </label>
              <span className="field-hint">Keep it private</span>
            </div>
            <input
              autoComplete={authMode === "register" ? "new-password" : "current-password"}
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              minLength={8}
              required
              type="password"
              value={password}
            />

            {authMode === "register" && (
              <>
                <label className="field-label photo-label" htmlFor="profile-picture">
                  Profile picture
                </label>
                <label className="upload-field" htmlFor="profile-picture">
                  {photoUrl ? (
                    <img className="upload-avatar" src={photoUrl} alt="" />
                  ) : (
                    <span className="upload-icon" aria-hidden="true">
                      ↑
                    </span>
                  )}
                  <span className="upload-copy">
                    <strong>{photo ? photo.name : "Choose a picture"}</strong>
                    <span>
                      {photo ? "Ready to upload" : "PNG, JPG or GIF · up to 5 MB"}
                    </span>
                  </span>
                  <span className="browse-button">Browse</span>
                </label>
                <input
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="visually-hidden"
                  id="profile-picture"
                  name="profilePicture"
                  onChange={handlePhotoChange}
                  required
                  type="file"
                />
              </>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button className="submit-button" disabled={isSubmitting} type="submit">
              {isSubmitting
                ? "Please wait..."
                : authMode === "register"
                  ? "Create account"
                  : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="privacy-note">
            <span aria-hidden="true">✳</span>{" "}
            {authMode === "register"
              ? "Your password is securely hashed and never shown on your dashboard."
              : "Your password stays private and is never shown on your dashboard."}
          </p>
        </div>
      </section>

      <footer className="page-footer">
        <span>© 2025 Orbit</span>
        <span>Made for your everyday</span>
      </footer>
    </main>
  );
}

export default App;
