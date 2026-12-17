class AuthorizationService {
  canRender(permissions = [], global = []) {
    const json = localStorage.getItem("user");
    const user = JSON.parse(json);

    const isSuperAdmin = Boolean(parseInt(user?.isSuperAdmin));
    const isAdmin = Boolean(parseInt(user?.isAdmin));

    if (isSuperAdmin) {
      return true;
    } else if (isAdmin) {
      // Check for permission boundary if necessary
      // For now return true
      return true;
    }

    global = global.map((perm) => perm?.toLowerCase());
    let show = true;

    permissions.forEach((perm) => {
      if (!global.includes(perm?.toLowerCase())) show = false;
    });

    return show;
  }

  canShow(permission) {
    const json = localStorage.getItem("user");
    let user = JSON.parse(json);

    const isSuperAdmin = Boolean(parseInt(user?.isSuperAdmin));
    const isAdmin = Boolean(parseInt(user?.isAdmin));

    if (isSuperAdmin) {
      return true;
    } else if (isAdmin) {
      // Check for permission boundary if necessary
      // For now return true
      return true;
    }

    // Match Renderer/canRender: permission names are case-insensitive.
    return (
      typeof permission === "string" &&
      permission.length > 0 &&
      (user?.permissions || []).some(
        (granted) =>
          typeof granted === "string" &&
          granted.toLowerCase() === permission.toLowerCase(),
      )
    );
  }

  hide(hideFor) {
    const json = localStorage.getItem("user");
    let user = JSON.parse(json);

    const isSuperAdmin = Boolean(parseInt(user?.isSuperAdmin));
    const isAdmin = Boolean(parseInt(user?.isAdmin));

    switch (hideFor) {
      case "!admin":
        const doHide = !(isAdmin || isSuperAdmin);
        return doHide;

      default:
        return false;
    }
  }
}

export default AuthorizationService;
