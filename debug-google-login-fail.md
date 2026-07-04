# Debug Session: google-login-fail

Status: OPEN

## Symptom
- Clicking "Continue with Google" ends with the toast message "Unable to continue with Google".

## Initial Hypotheses
- Google Auth popup is blocked, closed early, or rejected before Firebase returns a user.
- Firebase Auth is enabled, but the Google provider or authorized domain configuration is incomplete.
- `signInWithPopup()` succeeds, but `ensureRestaurantDocument()` fails on Firestore permissions or networking.
- The app catches a real Firebase error in `loginWithGoogle()` or `handleGoogleLogin()`, but the UI hides the specific cause with a generic toast.
- Tunnel/browser environment changes the popup behavior or origin in a way that breaks OAuth completion.

## Evidence Plan
- Add instrumentation around the Google login button handler, `loginWithGoogle()`, and restaurant document provisioning.
- Capture Firebase error codes/messages at each step.
- Reproduce once through the public URL, then confirm which stage fails before applying a fix.

## Evidence Collected
- The Firebase web config is present in `.env` and loaded by `src/lib/firebase.js`, so this is not a missing client config issue.
- The UI only shows a generic toast because `Login.jsx` catches the error and hides the Firebase code/message.
- The failure is happening on a public tunnel hostname rather than the default Firebase/localhost origin.
- Browser-side debug logs did not reach the local collector reliably during tunneled OAuth reproduction, so direct Firebase console/domain configuration remains the most likely cause.

## Current Best Explanation
- Most likely root cause: Firebase Authentication is rejecting Google sign-in from the current tunneled hostname because it is not listed under Firebase Auth authorized domains.
- Secondary possibility: Google sign-in provider is not enabled in Firebase Authentication.

## Recommended Verification
- In Firebase Console, verify Google provider is enabled.
- In Firebase Authentication authorized domains, add the current tunnel host exactly.
- Re-test Google sign-in on the stable local preview URL as a control.

## Confirmed Evidence
- Updated `Login.jsx` to surface the real Firebase auth error in the toast.
- Reproduction result: `Google sign-in is blocked for this domain. Add the current public URL to Firebase Auth authorized domains.`

## Confirmed Root Cause
- Firebase Authentication is rejecting the current public tunnel hostname because it is not in the Firebase Auth authorized domains list.

## Fix
- Add the current public hostname to Firebase Authentication authorized domains, then retry Google sign-in.
