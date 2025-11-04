import dotenv from 'dotenv';
dotenv.config();

export const WP_URL = process.env.WP_URL!;
export const WP_ADMIN_USER = process.env.WP_ADMIN_USER!;
export const WP_ADMIN_PASS = process.env.WP_ADMIN_PASS!;
