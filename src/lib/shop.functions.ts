import { serverOff } from "./xodia-server-off";


export const getShop = serverOff("getShop", "database");

export const getProductReviews = serverOff("getProductReviews", "database");

export const getShopAccount = serverOff("getShopAccount", "database");