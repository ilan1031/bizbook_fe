"use client";
import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Drawer,
  IconButton,
  TextField,
  Typography,
  Select,
  MenuItem,
  AppBar,
  Toolbar,
  InputBase,
  Divider,
  Popper,
  Paper,
  Avatar,
  useTheme,
  Popover,
  ListItemButton,
  List,
  ListItemText,
} from "@mui/material";
import {
  Search,
  Menu,
  Close,
  Notifications,
  Settings,
  ArrowDropDown,
  Update,
  Assistant,
} from "@mui/icons-material";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import UpdateIcon from "@mui/icons-material/Update";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import AccountBoxOutlinedIcon from "@mui/icons-material/AccountBoxOutlined";
import AppsIcon from "@mui/icons-material/Apps";
import Image from "next/image";
import { useRouter } from "next/navigation";
import apiService from "../services/axiosService";
import { usePermissions } from "../services/PermissionProvider";
import {
  AppsMenu,
  GlobalSearch,
  NotificationsMenu,
  QuickCreateMenu,
  RefreshButton,
  SettingsMenu,
} from "./navbar/TopBarMenus";
import { useAppTour } from "../services/AppTour";

const AppTourButton = () => {
  const tour = useAppTour();
  if (!tour?.enabled) return null;
  return (
    <IconButton
      aria-label="Open app tour"
      onClick={tour.openTour}
      size="small"
      sx={{ color: "menu.text.normal", mr: 0.5 }}
      title="App tour"
    >
      <MenuBookIcon fontSize="small" />
    </IconButton>
  );
};
const Navbar = ({ onMenuClick }: { onMenuClick?: () => void } = {}) => {
  const [orgDropdownOpen, setOrgDropdownOpen] = useState<boolean>(false);
  const [open, setOpen] = useState<boolean>(false); // This is for the organization drawer
  const [profileOpen, setProfileOpen] = useState<boolean>(false); // Add this new state for profile popover

  // const [open, setOpen] = useState<boolean>(false);
  const router = useRouter();
  const perms = usePermissions();
  const [userName, setUserName] = useState<any>("");
  const [profileImage, setProfileImage] = useState<any>("");
  const [orgData, setOrgData] = useState<any>([]);
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = React.useState<any>(null);
  const openProfile = Boolean(anchorEl);
  const getOrg = async () => {
    try {
      let params = {
        url: "api/v1/org/get-organisation",
        method: "POST",
      };
      let response = await apiService(params);
      //   console.log("response", response);
      if (response.statusCode == 200) {
        setOrgData(response.data.data);
      }
    } catch (error) {
      console.log("getOrg error", error);
    }
  };
  const toggleDrawer = (newOpen) => () => {
    getOrg();
    setOpen(newOpen);
  };
  const handleOrgClose = () => {
    setOrgDropdownOpen(false);
  };
  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };
  useEffect(() => {
    // Browser-only values, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUserName(localStorage.getItem("user_name") || "");
    getOrg();
    apiService({ method: "GET", url: "api/v1/user/profile" })
      .then((response) => setProfileImage(response.data?.data?.profile_image || ""))
      .catch((error) => console.error("Couldn't load the profile photo:", error));
    const updateProfileImage = (event) => setProfileImage(event.detail || "");
    const updateOrganizationImage = (event) =>
      setOrgData((current) =>
        current.map((organization) =>
          String(organization.organization_id) === String(event.detail?.organization_id)
            ? { ...organization, org_image: event.detail.org_image || "" }
            : organization
        )
      );
    window.addEventListener("profile-image-updated", updateProfileImage);
    window.addEventListener("organization-image-updated", updateOrganizationImage);
    return () => {
      window.removeEventListener("profile-image-updated", updateProfileImage);
      window.removeEventListener("organization-image-updated", updateOrganizationImage);
    };
  }, []);
  // The org button shows the organisation being worked in, not the user.
  const currentOrgId = typeof window !== "undefined" ? localStorage.getItem("organization_id") : null;
  const currentOrgName =
    (Array.isArray(orgData) && orgData.find((o) => String(o.organization_id) === String(currentOrgId))?.org_name) ||
    userName;
  const switchOrg = (orgId) => {
    if (String(orgId) === String(currentOrgId)) return setOpen(false);
    localStorage.setItem("organization_id", orgId);
    // A full reload, so every page and cache starts over in the new organisation.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/home");
  };

  // Update the avatar click handler
  const handleAvatarClick = (event) => {
    setAnchorEl(event.currentTarget);
    setProfileOpen(true);
  };

  const handleProfileClose = () => {
    setAnchorEl(null);
    setProfileOpen(false);
  };

  // Add logout handler
  const handleLogout = () => {
    // Clear localStorage
    localStorage.clear();
    // Or if you want to clear specific items:
    // localStorage.removeItem("user_name");
    // localStorage.removeItem("token");
    // localStorage.removeItem("user_id");

    handleProfileClose();

    // Redirect to login page or home page
    router.push("/organisation/login"); // Update this path according to your login route
  };
  return (
    <AppBar
      data-rbac-ignore
      position="static"
      sx={(theme) => ({
        background: `linear-gradient(
        180deg,
        ${theme.palette.primary.main} 0%,
        ${theme.palette.primary.main} 100%
      )`,
        boxShadow: "none",
      })}
    >
      <Toolbar
        sx={{ display: "flex" as const, justifyContent: "space-between" as const, p: "6px" }}
      >
        {/* Logo */}
        <Box display="flex" alignItems="center">
          {/* Phones and small tablets: the sidebar opens from here. */}
          <IconButton
            aria-label="Open menu"
            onClick={onMenuClick}
            size="small"
            sx={{ display: { xs: "inline-flex", md: "none" }, mr: 0.5, color: "menu.text.normal" }}
          >
            <Menu />
          </IconButton>
          <MenuBookIcon
            sx={{ fontSize: 22, mr: 1, color: "menu.text.normal" }}
          />
          <Typography
            color="menu.text.normal"
            variant="h6"
            fontSize={18}
            fontWeight={500}
            sx={{ display: { xs: "none", md: "block" } }}
          >
            Books
          </Typography>
        </Box>
        {/* Center - Refresh & Search */}
        <Box display="flex" alignItems="center" flex={1} minWidth={0} overflow="hidden" ml={{ xs: 1, md: 2, lg: 6 }}>
          <RefreshButton />
          {perms?.can("globalSearch") && <GlobalSearch />}
        </Box>
        {/* Right Side Controls (on a phone the gaps are narrower, so the bar fits 390px) */}
        <Box display="flex" alignItems="center" flexShrink={0} ml={{ xs: 0, sm: 1, lg: 4 }}>
          <Box>
            {/* Org Dropdown */}
            <Button
              onClick={toggleDrawer(true)}
              aria-label={`Organisation: ${currentOrgName}`}
              sx={{
                color: "menu.text.normal",
                fontSize: 14,
                cursor: "pointer" as const,
                mr: { xs: 0, sm: 1 },
                px: { xs: 0.5, sm: 1 },
                display: "flex" as const,
                alignItems: "center" as const,
                fontWeight: "800" as const,
              }}
            >
              {/* The name is hidden on a phone so the bar fits 390px; the arrow still opens the list. */}
              <Box
                component="span"
                sx={{
                  display: { xs: "none", sm: "inline-block" },
                  maxWidth: { sm: 110, md: 140, lg: "none" }, // leaves the search box room on a tablet
                  overflow: "hidden" as const,
                  textOverflow: "ellipsis" as const,
                  whiteSpace: "nowrap" as const,
                  verticalAlign: "middle",
                }}
              >
                {currentOrgName.length > 18 ? `${currentOrgName.slice(0, 18)}...` : currentOrgName}
              </Box>{" "}
              <ArrowDropDown />
            </Button>
            {/* <Popper
              open={orgDropdownOpen}
              anchorEl={anchorEl}
              placement="bottom-start"
              style={{ zIndex: 1300 }}
            >
              <Paper
                sx={{
                  width: 350,
                  mt: 1,
                  boxShadow: 5,
                  borderRadius: 2,
                  backgroundColor: "white",
                  color: "#1a1f36",
                  overflow: "hidden" as const,
                }}
              > */}
            <Drawer open={open} onClose={toggleDrawer(false)} anchor="right">
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                px={2}
                py={1.5}
              >
                <Typography fontWeight={600}>Organizations</Typography>
                <Box display="flex" alignItems="center" gap={1}>
                  <Button
                    size="small"
                    sx={{ textTransform: "none" as const }}
                    onClick={() => {
                      setOpen(false);
                      router.push("/organization-list");
                    }}
                  >
                    Manage
                  </Button>
                  <IconButton
                    onClick={toggleDrawer(false)}
                    size="small"
                    sx={{ color: "#475569" }}
                  >
                    <Close fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
              <Divider />
              <Box px={2} py={1}>
                <Typography variant="subtitle2" color="#64748b" mb={1}>
                  My Organizations
                </Typography>
                {orgData.length > 0 &&
                  orgData.map((data) => {
                    return (
                      <React.Fragment key={data.organization_id}>
                        <Box
                          onClick={() => switchOrg(data.organization_id)}
                          display="flex"
                          alignItems="center"
                          p={1}
                          sx={{
                            borderRadius: 1,
                            backgroundColor: "#f8fafc",
                            cursor: "pointer" as const,
                            border: "1px solid #e2e8f0",
                            transition: "0.2s",
                            "&:hover": {
                              backgroundColor: "#f1f5f9",
                            },
                          }}
                          mb={1}
                        >
                          <Avatar
                            src={data.org_image || undefined}
                            alt={`${data.org_name} logo`}
                            sx={{
                              width: 30,
                              height: 30,
                              borderRadius: "6px",
                              backgroundColor: "#e2e8f0",
                              mr: 2,
                            }}
                          >
                            <GroupOutlinedIcon fontSize="small" />
                          </Avatar>
                          <Box flex={1}>
                            <Typography fontSize={14} fontWeight={500}>
                              {data.org_name}
                            </Typography>
                            <Typography
                              fontSize={12}
                              color="#94a3b8"
                              sx={{
                                display: "flex" as const,
                                alignItems: "center" as const,
                                gap: 0.5,
                              }}
                            >
                              Organization ID: {data.organization_id} • Free
                            </Typography>
                          </Box>
                          {/* <Box sx={{ ml: 1 }}>
                    <img
                      src="/checkmark.svg"
                      width={18}
                      height={18}
                      alt="selected"
                    />
                  </Box> */}
                        </Box>
                      </React.Fragment>
                    );
                  })}
              </Box>
            </Drawer>
            {/* </Paper>
            </Popper> */}
          </Box>
          {perms?.can("quickCreate") && <QuickCreateMenu />}
          {perms?.canAccessPath("/bot") && (
            <Button
              data-rbac-ignore
              onClick={() => router.push("/bot")}
              aria-label="AI assistant"
              sx={{
                color: "menu.text.normal",
                fontSize: 14,
                cursor: "pointer" as const,
                display: "flex" as const,
                alignItems: "center" as const,
              }}
            >
              <Assistant />
            </Button>
          )}
          {/* Icons */}
          {perms?.can("appTour") && <AppTourButton />}
          {perms?.can("notifications") && <NotificationsMenu />}
          <SettingsMenu />
          {/* Avatar */}
          <Avatar
            src={profileImage || undefined}
            alt="Profile photo"
            sx={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              color: "menu.text.default",
              bgcolor: "menu.text.normal",
              display: "flex" as const,
              alignItems: "center" as const,
              justifyContent: "center" as const,
              mx: { xs: 1, lg: 2 },
              fontWeight: 600,
              cursor: "pointer" as const,
            }}
            onClick={handleAvatarClick}
          >
            {userName.slice(0, 1)}
          </Avatar>

          {/* <Popover
            open={open}
            anchorEl={anchorEl}
            onClose={handleClose}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "left",
            }}
            PaperProps={{
              sx: { mt: 1, minWidth: 150, borderRadius: 2 },
            }}
          >
            <List dense>
              {["Profile", "My account", "Logout"].map((text) => (
                <ListItemButton key={text} onClick={handleClose}>
                  <ListItemText primary={text} />
                </ListItemButton>
              ))}
            </List>
          </Popover> */}

          <Popover
            open={profileOpen} // Updated state variable
            anchorEl={anchorEl}
            onClose={handleProfileClose} // Updated handler
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "left",
            }}
            PaperProps={{
              sx: { mt: 1, minWidth: 150, borderRadius: 2 },
            }}
          >
            <List dense>
              <ListItemButton
                onClick={() => {
                  handleProfileClose();
                  router.push("/profile");
                }}
              >
                <ListItemText primary="My profile" secondary={userName || null} />
              </ListItemButton>
              <ListItemButton
                onClick={() => {
                  handleProfileClose();
                  router.push("/organization-list");
                }}
              >
                <ListItemText primary="Organizations" />
              </ListItemButton>
              <ListItemButton onClick={handleLogout}>
                <ListItemText primary="Logout" />
              </ListItemButton>
            </List>
          </Popover>

          {/* <Avatar
            sx={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              color: "menu.text.default",
              bgcolor: "menu.text.normal",
              fontSize: 18,
              display: "flex" as const,
              alignItems: "center" as const,
              justifyContent: "center" as const,
              mx: 2,
              fontWeight: 600,
            }}
          >{userName.slice(0, 1)}</Avatar>*/}
          <AppsMenu />
        </Box>
      </Toolbar>
    </AppBar>
  );
};
export default Navbar;
