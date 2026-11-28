import { serverOff } from "./xodia-server-off";
/* eslint-disable @typescript-eslint/no-explicit-any */
export const getCommunity = serverOff("getCommunity", "database");
export const getPost = serverOff("getPost", "database");
export const getMember = serverOff("getMember", "database", { identity: true });
export const memberAction = serverOff("memberAction", "database", { identity: true });
export const getAdmin = serverOff("getAdmin", "database", { identity: true });
export const saveAdmin = serverOff("saveAdmin", "database");
export const reviewMembership = serverOff("reviewMembership", "database");
export const simulateFan = serverOff("simulateFan", "database");
export const createShopOrder = serverOff("createShopOrder", "database", { action: true });
