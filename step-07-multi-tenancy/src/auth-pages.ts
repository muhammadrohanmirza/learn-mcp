import type { CompanyMembership } from "./org-db";
import { normalizeCompanyRole } from "./org-db";
import type { PendingUserInvitation } from "./org-management";

const AUTH_PAGE_HEADERS: HeadersInit = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CLIENT_SIGNED_OAUTH_QUERY_SCRIPT = `<script>
function buildSignedOAuthQuery(search) {
  var params = new URLSearchParams(search || "");
  var sig = params.get("sig");
  var baParams = params.getAll("ba_param");
  if (!sig || !baParams.length) {
    return "";
  }
  var allowed = new Set(baParams);
  var signed = new URLSearchParams();
  params.forEach(function (value, key) {
    if (key === "sig" || key === "ba_param" || allowed.has(key)) {
      signed.append(key, value);
    }
  });
  return signed.toString();
}
</script>`;

/**
 * Extracts only Better Auth's signed OAuth query parameters (`sig`, `ba_param`,
 * and the parameter names declared in `ba_param`), returning `""` when no
 * signed OAuth query is present.
 */
export function buildSignedOAuthQuery(search: string): string {
  const params = new URLSearchParams(search);
  const sig = params.get("sig");
  const baParams = params.getAll("ba_param");
  if (!sig || baParams.length === 0) {
    return "";
  }
  const allowed = new Set(baParams);
  const signed = new URLSearchParams();
  params.forEach((value, key) => {
    if (key === "sig" || key === "ba_param" || allowed.has(key)) {
      signed.append(key, value);
    }
  });
  return signed.toString();
}

function pageShell(title: string, body: string): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — Stockroom AI</title>
  <style>
    :root { color-scheme: light dark; }
    body {
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #0f172a; color: #e2e8f0; padding: 1rem;
    }
    .card {
      width: 100%; max-width: 440px; background: #1e293b;
      border: 1px solid #334155; border-radius: 12px; padding: 1.5rem;
      box-shadow: 0 20px 45px rgba(0,0,0,0.35);
    }
    h1 { font-size: 1.25rem; margin: 0 0 0.25rem; }
    p.sub { color: #94a3b8; font-size: 0.9rem; margin: 0 0 1.25rem; }
    .tabs { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
    .tab {
      flex: 1; padding: 0.5rem; border-radius: 8px; border: 1px solid #334155;
      background: transparent; color: #cbd5e1; cursor: pointer; font-weight: 600;
    }
    .tab.active { background: #2563eb; border-color: #2563eb; color: #fff; }
    label { display: block; font-size: 0.85rem; margin: 0.75rem 0 0.25rem; color: #cbd5e1; }
    input[type="text"], input[type="email"], input[type="password"] {
      width: 100%; box-sizing: border-box; padding: 0.6rem 0.75rem;
      border-radius: 8px; border: 1px solid #475569; background: #0f172a;
      color: #f8fafc; font-size: 0.95rem;
    }
    .org-option {
      display: flex; align-items: center; justify-content: space-between;
      gap: 0.75rem; padding: 0.75rem; margin-bottom: 0.5rem;
      border: 1px solid #334155; border-radius: 8px; background: #0f172a;
      cursor: pointer;
    }
    .org-option input { width: auto; margin-right: 0.5rem; }
    .org-left { display: flex; align-items: center; }
    button.primary {
      width: 100%; margin-top: 1.25rem; padding: 0.7rem; border-radius: 8px;
      border: 0; background: #2563eb; color: #fff; font-weight: 600;
      font-size: 0.95rem; cursor: pointer;
    }
    button.secondary {
      width: 100%; margin-top: 0.6rem; padding: 0.65rem; border-radius: 8px;
      border: 1px solid #475569; background: transparent; color: #cbd5e1;
      font-weight: 600; cursor: pointer;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .error {
      margin-top: 0.75rem; padding: 0.6rem 0.75rem; border-radius: 8px;
      background: #450a0a; border: 1px solid #b91c1c; color: #fecaca;
      font-size: 0.85rem; display: none;
    }
    .info {
      background: #0f172a; border: 1px solid #334155; border-radius: 8px;
      padding: 0.75rem; font-size: 0.85rem; margin-bottom: 1rem; word-break: break-word;
    }
    .badge {
      display: inline-block; padding: 0.15rem 0.5rem; border-radius: 999px;
      background: #1d4ed8; color: #dbeafe; font-size: 0.75rem; margin: 0.15rem 0.25rem 0.15rem 0;
    }
    .role-badge {
      display: inline-block; padding: 0.15rem 0.5rem; border-radius: 999px;
      background: #0f766e; color: #ccfbf1; font-size: 0.75rem; text-transform: uppercase;
    }
  </style>
</head>
<body>
  ${CLIENT_SIGNED_OAUTH_QUERY_SCRIPT}
  <main class="card">${body}</main>
</body>
</html>`;

  return new Response(html, { status: 200, headers: AUTH_PAGE_HEADERS });
}

export function renderSignInPage(url: URL): Response {
  const hasOAuth = Boolean(buildSignedOAuthQuery(url.search));
  const subtitle = hasOAuth
    ? "Sign in or create an account to connect your AI assistant to Stockroom."
    : "Sign in or create your Stockroom AI account.";

  const body = `
    <h1>Stockroom AI</h1>
    <p class="sub">${escapeHtml(subtitle)}</p>
    <div class="tabs">
      <button type="button" id="tab-signin" class="tab active">Sign In</button>
      <button type="button" id="tab-signup" class="tab">Create Account</button>
    </div>
    <form id="auth-form">
      <div id="name-wrap" style="display:none;">
        <label for="name">Full Name</label>
        <input id="name" name="name" type="text" autocomplete="name" placeholder="Rohan Mirza" />
      </div>
      <label for="email">Work Email</label>
      <input id="email" name="email" type="email" required autocomplete="email" placeholder="you@company.com" />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" required minlength="8" autocomplete="current-password" placeholder="At least 8 characters" />
      <div id="error-box" class="error"></div>
      <button id="submit-btn" class="primary" type="submit">Sign In</button>
    </form>
    <script>
      (function () {
        var mode = "signin";
        var tabSignIn = document.getElementById("tab-signin");
        var tabSignUp = document.getElementById("tab-signup");
        var nameWrap = document.getElementById("name-wrap");
        var nameInput = document.getElementById("name");
        var submitBtn = document.getElementById("submit-btn");
        var form = document.getElementById("auth-form");
        var errBox = document.getElementById("error-box");

        function setMode(next) {
          mode = next;
          var isUp = next === "signup";
          tabSignIn.classList.toggle("active", !isUp);
          tabSignUp.classList.toggle("active", isUp);
          nameWrap.style.display = isUp ? "block" : "none";
          nameInput.required = isUp;
          submitBtn.textContent = isUp ? "Create Account & Continue" : "Sign In";
          errBox.style.display = "none";
        }

        tabSignIn.addEventListener("click", function () { setMode("signin"); });
        tabSignUp.addEventListener("click", function () { setMode("signup"); });

        form.addEventListener("submit", async function (e) {
          e.preventDefault();
          errBox.style.display = "none";
          submitBtn.disabled = true;
          try {
            var oauthQuery = buildSignedOAuthQuery(window.location.search);
            var payload = {
              email: document.getElementById("email").value.trim(),
              password: document.getElementById("password").value
            };
            if (mode === "signup") {
              payload.name = nameInput.value.trim();
            }
            if (oauthQuery) {
              payload.oauth_query = oauthQuery;
            }
            var endpoint = mode === "signup" ? "/api/auth/sign-up/email" : "/api/auth/sign-in/email";
            var res = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify(payload)
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) {
              errBox.textContent = data.message || data.error_description || data.error || "Authentication failed.";
              errBox.style.display = "block";
              return;
            }
            if (data.url) {
              window.location.assign(data.url);
              return;
            }
            window.location.assign("/");
          } catch (err) {
            errBox.textContent = "Network error while signing in. Please try again.";
            errBox.style.display = "block";
          } finally {
            submitBtn.disabled = false;
          }
        });
      })();
    </script>`;

  return pageShell("Sign In", body);
}

export function renderSelectOrganizationPage(
  memberships: CompanyMembership[],
  activeOrganizationId?: string | null
): Response {
  const optionsHtml = memberships
    .map((m, index) => {
      const checked =
        activeOrganizationId === m.organizationId ||
        (!activeOrganizationId && index === 0)
          ? "checked"
          : "";
      const role = normalizeCompanyRole(m.role);
      return `
        <label class="org-option">
          <span class="org-left">
            <input type="radio" name="organizationId" value="${escapeHtml(m.organizationId)}" ${checked} />
            <span>
              <strong>${escapeHtml(m.organizationName)}</strong><br/>
              <small style="color:#94a3b8;">${escapeHtml(m.organizationSlug)}</small>
            </span>
          </span>
          <span class="role-badge">${escapeHtml(role)}</span>
        </label>`;
    })
    .join("");

  const body = `
    <h1>Select Company</h1>
    <p class="sub">Choose which Stockroom company this AI connector should access.</p>
    <form id="org-form">
      ${optionsHtml || '<div class="info">No company membership found for your account.</div>'}
      <div id="error-box" class="error"></div>
      <button id="continue-btn" class="primary" type="submit" ${memberships.length === 0 ? "disabled" : ""}>Continue</button>
    </form>
    <script>
      (function () {
        var form = document.getElementById("org-form");
        var btn = document.getElementById("continue-btn");
        var errBox = document.getElementById("error-box");

        form.addEventListener("submit", async function (e) {
          e.preventDefault();
          errBox.style.display = "none";
          var selected = form.querySelector('input[name="organizationId"]:checked');
          if (!selected) {
            errBox.textContent = "Please select a company.";
            errBox.style.display = "block";
            return;
          }

          btn.disabled = true;
          try {
            var setRes = await fetch("/api/auth/organization/set-active", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ organizationId: selected.value })
            });
            if (setRes.status === 401) {
              var retryQuery = buildSignedOAuthQuery(window.location.search);
              window.location.assign(retryQuery ? "/sign-in?" + retryQuery : "/sign-in");
              return;
            }
            var setData = await setRes.json().catch(function () { return {}; });
            if (!setRes.ok) {
              errBox.textContent = setData.message || setData.error || "Could not select company.";
              errBox.style.display = "block";
              return;
            }

            var oauthQuery = buildSignedOAuthQuery(window.location.search);
            var contPayload = { postLogin: true };
            if (oauthQuery) {
              contPayload.oauth_query = oauthQuery;
            }
            var contRes = await fetch("/api/auth/oauth2/continue", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify(contPayload)
            });
            var contData = await contRes.json().catch(function () { return {}; });
            if (!contRes.ok) {
              errBox.textContent = contData.message || contData.error_description || contData.error || "Could not continue authorization.";
              errBox.style.display = "block";
              return;
            }
            if (contData.url) {
              window.location.assign(contData.url);
              return;
            }
            errBox.textContent = "Selection saved, but no continuation URL was returned.";
            errBox.style.display = "block";
          } catch (err) {
            errBox.textContent = "Network error while selecting company.";
            errBox.style.display = "block";
          } finally {
            btn.disabled = false;
          }
        });
      })();
    </script>`;

  return pageShell("Select Company", body);
}

export function renderConsentPage(
  url: URL,
  activeCompany?: CompanyMembership | null
): Response {
  const clientId = url.searchParams.get("client_id") ?? "Unknown client";
  const rawScopes = (url.searchParams.get("scope") ?? "openid profile email")
    .split(/\s+/)
    .filter(Boolean);
  const resource = url.searchParams.get("resource") ?? `${url.origin}/mcp`;

  const scopeBadges = rawScopes
    .map((s) => `<span class="badge">${escapeHtml(s)}</span>`)
    .join("");

  const companyLine = activeCompany
    ? `<div style="margin-top:0.4rem;"><strong>Company:</strong> ${escapeHtml(activeCompany.organizationName)} <span class="role-badge">${escapeHtml(normalizeCompanyRole(activeCompany.role))}</span></div>`
    : "";

  const body = `
    <h1>Authorize Connector</h1>
    <p class="sub">An MCP client is requesting access to your Stockroom AI account.</p>
    <div class="info">
      <div><strong>Client:</strong> ${escapeHtml(clientId)}</div>
      ${companyLine}
      <div style="margin-top:0.4rem;"><strong>Resource:</strong> ${escapeHtml(resource)}</div>
      <div style="margin-top:0.5rem;"><strong>Requested Permissions:</strong><br/>${scopeBadges}</div>
    </div>
    <div id="error-box" class="error"></div>
    <button id="allow-btn" class="primary" type="button">Allow Access</button>
    <button id="deny-btn" class="secondary" type="button">Deny</button>
    <script>
      (function () {
        var allowBtn = document.getElementById("allow-btn");
        var denyBtn = document.getElementById("deny-btn");
        var errBox = document.getElementById("error-box");

        async function submitConsent(accept) {
          errBox.style.display = "none";
          allowBtn.disabled = true;
          denyBtn.disabled = true;
          try {
            var oauthQuery = buildSignedOAuthQuery(window.location.search);
            var consentPayload = { accept: accept };
            if (oauthQuery) {
              consentPayload.oauth_query = oauthQuery;
            }
            var res = await fetch("/api/auth/oauth2/consent", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify(consentPayload)
            });
            if (res.status === 401) {
              var retryQuery = buildSignedOAuthQuery(window.location.search);
              window.location.assign(retryQuery ? "/sign-in?" + retryQuery : "/sign-in");
              return;
            }
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) {
              errBox.textContent = data.message || data.error_description || data.error || "Could not process consent.";
              errBox.style.display = "block";
              return;
            }
            if (data.url) {
              window.location.assign(data.url);
              return;
            }
            errBox.textContent = "Authorization completed, but no redirect URL was returned.";
            errBox.style.display = "block";
          } catch (err) {
            errBox.textContent = "Network error while submitting consent.";
            errBox.style.display = "block";
          } finally {
            allowBtn.disabled = false;
            denyBtn.disabled = false;
          }
        }

        allowBtn.addEventListener("click", function () { submitConsent(true); });
        denyBtn.addEventListener("click", function () { submitConsent(false); });
      })();
    </script>`;

  return pageShell("Authorize Access", body);
}

export function renderInvitationsPage(options: {
  email?: string | null;
  emailVerified?: boolean;
  invitations?: PendingUserInvitation[];
  preselectedInvitationId?: string | null;
}): Response {
  if (!options.email) {
    const body = `
      <h1>Company Invitations</h1>
      <p class="sub">Sign in with your invited, verified work email to accept a company invitation.</p>
      <div class="info">
        This server does not send invitation emails. Ask your company admin for your invitation ID, then sign in first.
      </div>
      <a href="/sign-in"><button class="primary" type="button">Go to Sign In</button></a>`;
    return pageShell("Company Invitations", body);
  }

  const invitations = options.invitations ?? [];
  const verifiedBadge = options.emailVerified
    ? `<span class="role-badge">Email Verified</span>`
    : `<span class="badge" style="background:#991b1b;color:#fecaca;">Email Not Verified</span>`;

  const preselected = options.preselectedInvitationId?.trim() ?? "";
  const cardsHtml = invitations
    .map((inv, idx) => {
      const checked =
        preselected === inv.id || (!preselected && idx === 0) ? "checked" : "";
      return `
        <label class="org-option">
          <span class="org-left">
            <input type="radio" name="invitationId" value="${escapeHtml(inv.id)}" ${checked} />
            <span>
              <strong>${escapeHtml(inv.organizationName)}</strong><br/>
              <small style="color:#94a3b8;">ID: ${escapeHtml(inv.id)}</small>
            </span>
          </span>
          <span class="role-badge">${escapeHtml(inv.role)}</span>
        </label>`;
    })
    .join("");

  const verificationWarning = options.emailVerified
    ? ""
    : `<div class="error" style="display:block;margin-bottom:1rem;">Your email address is not verified. Only users with a verified email matching the invitation can accept.</div>`;

  const body = `
    <h1>Company Invitations</h1>
    <p class="sub">Signed in as <strong>${escapeHtml(options.email)}</strong> ${verifiedBadge}</p>
    ${verificationWarning}
    <form id="invite-form">
      ${cardsHtml || '<div class="info">No pending invitations found for your email address.</div>'}
      <div id="error-box" class="error"></div>
      <div id="success-box" class="info" style="display:none;border-color:#15803d;"></div>
      <button id="accept-btn" class="primary" type="submit" ${invitations.length === 0 || !options.emailVerified ? "disabled" : ""}>Accept Invitation</button>
    </form>
    <script>
      (function () {
        var form = document.getElementById("invite-form");
        var btn = document.getElementById("accept-btn");
        var errBox = document.getElementById("error-box");
        var okBox = document.getElementById("success-box");

        form.addEventListener("submit", async function (e) {
          e.preventDefault();
          errBox.style.display = "none";
          okBox.style.display = "none";
          var selected = form.querySelector('input[name="invitationId"]:checked');
          if (!selected) {
            errBox.textContent = "Please select an invitation.";
            errBox.style.display = "block";
            return;
          }

          btn.disabled = true;
          try {
            var res = await fetch("/api/auth/organization/accept-invitation", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ invitationId: selected.value })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) {
              errBox.textContent = data.message || data.error_description || data.error || "Could not accept invitation.";
              errBox.style.display = "block";
              return;
            }
            okBox.textContent = "Invitation accepted. Reconnect your MCP client to use your new company.";
            okBox.style.display = "block";
          } catch (err) {
            errBox.textContent = "Network error while accepting invitation.";
            errBox.style.display = "block";
          } finally {
            btn.disabled = false;
          }
        });
      })();
    </script>`;

  return pageShell("Company Invitations", body);
}
