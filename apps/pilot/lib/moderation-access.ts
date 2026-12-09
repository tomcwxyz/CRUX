export const moderationConfigured=()=>Boolean(process.env.CRUX_MODERATION_KEY&&process.env.CRUX_MODERATION_KEY.length>=32);
