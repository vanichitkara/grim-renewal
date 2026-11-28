// Site access bookkeeping. Pure over an injected `permissions` object (chrome.permissions in the
// extension, a fake in tests). The manifest asks for NO host access up front, so every origin
// chrome.permissions.getAll() reports was granted by an Allow click for a run. Releasing them all
// is always safe, and it also cleans up grants left by a run that ended early or by an older build.

/** Remove every site the extension can reach, except `keep` (an origin like "https://a.com"). */
export async function releaseGrants(permissions, keep = null) {
  let origins = [];
  try {
    origins = ((await permissions.getAll()).origins || []).filter((o) => !keep || o !== keep + '/*');
  } catch {
    return [];
  }
  if (origins.length === 0) return [];
  try {
    await permissions.remove({ origins });
  } catch {
    // One bad pattern must not keep the rest: try one by one.
    for (const o of origins) {
      try { await permissions.remove({ origins: [o] }); } catch { /* best effort */ }
    }
  }
  return origins;
}

/** Sites the extension can reach right now, as origins ("https://a.com"). */
export async function grantedSites(permissions) {
  try {
    return ((await permissions.getAll()).origins || []).map((o) => o.replace(/\/\*$/, ''));
  } catch {
    return [];
  }
}
