const AdminSetting = require('../models/AdminSetting');
const { isDbConnected, readJson, writeJson } = require('../services/adminStorage');

const VALID_PAGE_SEO_KEYS = new Set([
  'home',
  'about',
  'contact',
  'privacy',
  'terms',
  'login',
  'signup',
  'dashboard',
  'keyword-research',
  'keywords-finder',
  'local-keywords',
  'competitor-gap',
  'domain-metrics',
  'geotag',
  'remove-metadata',
  'history'
]);

const DEFAULT_SETTINGS = {
  general: {
    siteName: 'KWEverywhere',
    tagline: 'Instant Search Volume, CPC & SEO Intelligence',
    contactEmail: 'support@kweverywhere.com',
    defaultCredits: 250,
    allowRegistration: true
  },
  seo: {
    metaTitle: 'KWEverywhere - Free Keyword Research & SEO Tools',
    metaDescription: 'Discover high-intent keywords, search volume, CPC, and competition with real-time analytics.',
    keywords: 'keyword research, seo tool, cpc checker, search volume',
    ogImageUrl: '',
    robotsTxt: 'User-agent: *\nAllow: /'
  },
  social: {
    twitter: 'https://twitter.com',
    linkedin: 'https://linkedin.com',
    github: 'https://github.com'
  },
  pageSeo: {}
};

function sanitizePageSeo(data) {
  const sanitized = {};

  for (const [key, entry] of Object.entries(data)) {
    if (!VALID_PAGE_SEO_KEYS.has(key)) continue;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;

    const cleanEntry = {};

    if (typeof entry.title === 'string') {
      cleanEntry.title = entry.title.trim().slice(0, 120);
    }

    if (typeof entry.description === 'string') {
      cleanEntry.description = entry.description.trim().slice(0, 320);
    }

    if (typeof entry.ogImage === 'string') {
      const trimmedOg = entry.ogImage.trim().slice(0, 500);
      if (trimmedOg === '' || trimmedOg.startsWith('http://') || trimmedOg.startsWith('https://')) {
        cleanEntry.ogImage = trimmedOg;
      }
    }

    sanitized[key] = cleanEntry;
  }

  return sanitized;
}

exports.getSettings = async (req, res) => {
  try {
    if (isDbConnected()) {
      const settingsList = await AdminSetting.find({ key: { $ne: 'admin_credentials' } });
      const result = { ...DEFAULT_SETTINGS, pageSeo: {} };
      settingsList.forEach(s => {
        if (s.key && s.value) result[s.key] = { ...result[s.key], ...s.value };
      });
      return res.status(200).json({ success: true, settings: result });
    }

    const saved = readJson('settings.json', DEFAULT_SETTINGS);
    return res.status(200).json({
      success: true,
      settings: {
        ...DEFAULT_SETTINGS,
        ...saved,
        pageSeo: saved?.pageSeo || {}
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const { group, data } = req.body;
    if (!group) {
      return res.status(400).json({ success: false, message: 'Settings group and data are required.' });
    }

    if (group === 'admin_credentials') {
      return res.status(400).json({ success: false, message: 'Use change-password to update admin credentials.' });
    }

    let payload = data;

    if (group === 'pageSeo') {
      if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        return res.status(400).json({ success: false, message: 'pageSeo data must be an object.' });
      }
      payload = sanitizePageSeo(data);
    } else if (!data) {
      return res.status(400).json({ success: false, message: 'Settings group and data are required.' });
    }

    if (isDbConnected()) {
      const updated = await AdminSetting.findOneAndUpdate(
        { key: group },
        { key: group, value: payload },
        { upsert: true, new: true }
      );
      return res.status(200).json({ success: true, message: 'Settings updated successfully.', setting: updated });
    }

    const settings = readJson('settings.json', DEFAULT_SETTINGS);
    settings[group] = group === 'pageSeo' ? payload : { ...(settings[group] || {}), ...payload };
    writeJson('settings.json', settings);

    return res.status(200).json({ success: true, message: 'Settings updated successfully.', setting: { key: group, value: settings[group] } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPublicSettings = async (req, res) => {
  try {
    if (isDbConnected()) {
      const [general, seo, social, pageSeo] = await Promise.all([
        AdminSetting.findOne({ key: 'general' }),
        AdminSetting.findOne({ key: 'seo' }),
        AdminSetting.findOne({ key: 'social' }),
        AdminSetting.findOne({ key: 'pageSeo' })
      ]);

      res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({
        success: true,
        settings: {
          general: general ? general.value : DEFAULT_SETTINGS.general,
          seo: seo ? seo.value : DEFAULT_SETTINGS.seo,
          social: social ? social.value : DEFAULT_SETTINGS.social,
          pageSeo: pageSeo && pageSeo.value ? pageSeo.value : {}
        }
      });
    }

    const saved = readJson('settings.json', DEFAULT_SETTINGS);
    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      success: true,
      settings: {
        general: saved.general || DEFAULT_SETTINGS.general,
        seo: saved.seo || DEFAULT_SETTINGS.seo,
        social: saved.social || DEFAULT_SETTINGS.social,
        pageSeo: saved.pageSeo || {}
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
