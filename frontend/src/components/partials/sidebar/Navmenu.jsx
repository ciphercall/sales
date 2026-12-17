import React, { useEffect, useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { toggleActiveChat } from "@/pages/app/chat/store";
import { useDispatch } from "react-redux";
import useMobileMenu from "@/hooks/useMobileMenu";
import Submenu from "./Submenu";
import { findActiveMenuLink } from "./menuActive";
import AuthorizationService from "@/services/AuthorizationService";

const Navmenu = ({ menus }) => {
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const svc = useMemo(() => new AuthorizationService(), []);
  const location = useLocation();
  const locationName = location.pathname.replace("/", "");
  const [mobileMenu, setMobileMenu] = useMobileMenu();
  const [activeMultiMenu, setMultiMenu] = useState(null);
  const dispatch = useDispatch();

  const toggleSubmenu = (i) => {
    setActiveSubmenu((prev) => (prev === i ? null : i));
  };

  const toggleMultiMenu = (j) => {
    setMultiMenu((prev) => (prev === j ? null : j));
  };

  // Preprocess menus with extra filtering using canShow() on submenu items.
  const filteredMenus = useMemo(() => {
    // console.log("Original menus:", menus);
    const processed = menus
      .map((item) => {
        // console.log("Processing parent menu:", item.title);
        // Hide the parent if permissions indicate it should be hidden.
        if (svc.hide(item?.hideFor)) {
          // console.log(`Hiding parent menu "${item.title}" due to permission (hideFor: ${item.hideFor}).`);
          return null;
        }

        // Process submenu items if a child array exists.
        if (Array.isArray(item.child)) {
          // console.log(`Menu "${item.title}" has submenus:`, item.child.map(child => child?.childtitle));
          // Filter out invalid or unauthorized submenu items.
          const filteredChild = item.child.filter((childItem) => {
            if (!childItem) {
              // console.log(`Found undefined submenu in "${item.title}", filtering it out.`);
              // return false;
            }
            // Use canShow similar to your Submenu component.
            if (!childItem?.public && !svc.canShow(childItem?.permission)) {
              // console.log(`Filtering out submenu "${childItem.childtitle}" in "${item.title}" due to permission (canShow false).`);
              return false;
            }
            // Also check if the submenu has a valid title.
            if (!childItem.childtitle) {
              // console.log(`Submenu in "${item.title}" lacks a valid title; filtering it out.`);
              return false;
            }
            // Process nested multi_menu if it exists.
            if (childItem.multi_menu && Array.isArray(childItem.multi_menu)) {
              // console.log(
              //   `Submenu "${childItem.childtitle}" has multi_menu items before filtering:`,
              //   childItem.multi_menu.map(nested => nested?.title)
              // );
              const filteredMulti = childItem.multi_menu.filter(
                (nestedItem) => {
                  if (!nestedItem) {
                    // console.log(`Found undefined nested multi_menu item in submenu "${childItem.childtitle}", filtering it out.`);
                    return false;
                  }
                  if (svc.hide(nestedItem?.hideFor)) {
                    // console.log(
                    //   `Hiding nested multi_menu item "${nestedItem.title}" in submenu "${childItem.childtitle}" due to permission (hideFor: ${nestedItem.hideFor}).`
                    // );
                    return false;
                  }
                  return true;
                },
              );
              childItem.multi_menu = filteredMulti;
            }
            return true;
          });
          // console.log(`After filtering, submenu items for "${item.title}":`, filteredChild.map(child => child.childtitle));
          // If no valid submenu items remain, do not render the parent.
          if (filteredChild.length === 0) {
            // console.log(`No valid submenu items left for menu "${item.title}" (length is ${filteredChild.length}), so hiding this menu.`);
            return null;
          }
          return { ...item, child: filteredChild };
        }
        // Optionally: if no submenu array exists, return the item as-is.
        // console.log(`Menu "${item.title}" has no submenu array.`);
        return item;
      })
      .filter((item) => item !== null);
    // console.log("Filtered menus after processing:", processed.map(item => item.title));
    return processed;
  }, [menus, svc]);

  // Effect for updating document title whenever locationName changes.
  useEffect(() => {
    document.title = `Sales & Accounts | ${locationName}`;
  }, [locationName]);

  // Effect for handling mobile menu and toggling active chat.
  useEffect(() => {
    dispatch(toggleActiveChat(false));
    // Only reset mobileMenu if the viewport width is above the mobile threshold.
    if (mobileMenu && window.innerWidth >= 1280) {
      setMobileMenu(false);
    }
  }, [mobileMenu, dispatch, setMobileMenu]);

  // Resolve on navigation (including a direct load); manual toggles remain usable.
  useEffect(() => {
    const parent = filteredMenus.findIndex((item) =>
      findActiveMenuLink(item, location.pathname),
    );
    setActiveSubmenu(parent < 0 ? null : parent);
    const children = filteredMenus[parent]?.child || [];
    const nested = children.findIndex(
      (item) => item.multi_menu && findActiveMenuLink(item, location.pathname),
    );
    setMultiMenu(nested < 0 ? null : nested);
  }, [location.pathname, filteredMenus]);

  return (
    <>
      <ul>
        {filteredMenus.map((item, i) => {
          const activeLink = findActiveMenuLink(item, location.pathname);
          const activeLabel =
            activeLink?.childtitle ||
            activeLink?.multiTitle ||
            activeLink?.title;
          const menuLabel =
            activeLink && activeLink !== item
              ? `${item.title} → ${activeLabel}`
              : item.title;
          // Compute style properties if they exist.
          const parentStyle =
            activeSubmenu === i && item.selectionColor
              ? { backgroundColor: item.selectionColor, color: item.fontColor }
              : {
                  backgroundColor: item.bgColor || "transparent",
                  // Let the menu's light/dark CSS choose the default text color.
                  color: item.fontColor || undefined,
                };

          return (
            <li
              key={i}
              className={`single-sidebar-menu ${item.child ? "item-has-children" : ""} ${activeSubmenu === i ? "open" : ""} ${activeLink ? "route-active" : ""} ${activeLink && !item.child ? "menu-item-active" : ""}`}
            >
              {/* For standalone links (if any) */}
              {!item.child && !item.isHeadr && (
                <Link
                  className={`menu-link ${activeLink ? "active" : ""}`}
                  aria-current={activeLink ? "page" : undefined}
                  to={"/" + (item.link || "").replace(/^\/+/, "")}
                >
                  <span className="menu-icon flex-grow-0">
                    <Icon icon={item.icon} />
                  </span>
                  <div className="text-box flex-grow">{item.title}</div>
                  {item.badge && (
                    <span className="menu-badge">{item.badge}</span>
                  )}
                </Link>
              )}
              {/* For menu labels */}
              {item.isHeadr && !item.child && (
                <div className="menulabel">{item.title}</div>
              )}
              {/* Parent menu that has submenus */}
              {item.child && (
                <div
                  className={`menu-link ${
                    activeSubmenu === i
                      ? "parent_active not-collapsed"
                      : "collapsed"
                  }`}
                  onClick={() => toggleSubmenu(i)}
                  role="button"
                  tabIndex={0}
                  aria-label={menuLabel}
                  aria-expanded={activeSubmenu === i}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      toggleSubmenu(i);
                    }
                  }}
                  style={parentStyle}
                >
                  <div className="flex flex-1 items-start">
                    <span className="menu-icon">
                      <Icon icon={item.icon} />
                    </span>
                    <div className="text-box">{item.title}</div>
                  </div>
                  <div className="flex-0">
                    <div
                      className={`menu-arrow transform transition-all duration-300 ${
                        activeSubmenu === i ? "rotate-90" : ""
                      } ${
                        activeSubmenu === i || activeLink
                          ? "menu-arrow-active"
                          : ""
                      }`}
                    >
                      <Icon icon="heroicons-outline:chevron-right" />
                    </div>
                  </div>
                </div>
              )}

              {/* Pass the same styleProps down to the Submenu so children can be styled similarly */}
              <Submenu
                activeSubmenu={activeSubmenu}
                item={item}
                i={i}
                toggleMultiMenu={toggleMultiMenu}
                activeMultiMenu={activeMultiMenu}
                styleProps={{
                  bgColor: item.bgColor,
                  fontColor: item.fontColor,
                  selectionColor: item.selectionColor,
                }}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default Navmenu;
