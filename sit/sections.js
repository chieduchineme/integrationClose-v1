// Pitch section definitions — 24 zones across 3 thirds
// Coordinate system: x=0 own goal, x=1 opponent goal, y=0 right flank, y=1 left flank
// Each section has: center [x,y], label, column for drawing
typeof SITU==='undefined'&&(window.SITU={});

window.SECTIONS = {
// OWN THIRD — deep row (x: 0.00–0.165)
'OT-DRW':[.08,.13],'OT-DRC':[.08,.38],'OT-DLC':[.08,.63],'OT-DLW':[.08,.88],
// OWN THIRD — high row (x: 0.165–0.33)
'OT-HRW':[.25,.13],'OT-HRC':[.25,.38],'OT-HLC':[.25,.63],'OT-HLW':[.25,.88],
// MIDDLE THIRD — deep row (x: 0.33–0.50)
'MT-DRW':[.42,.13],'MT-DRC':[.42,.38],'MT-DLC':[.42,.63],'MT-DLW':[.42,.88],
// MIDDLE THIRD — high row (x: 0.50–0.67)
'MT-HRW':[.58,.13],'MT-HRC':[.58,.38],'MT-HLC':[.58,.63],'MT-HLW':[.58,.88],
// FINAL THIRD — entry row (x: 0.67–0.835)
'FT-ERW':[.75,.13],'FT-ERC':[.75,.38],'FT-ELC':[.75,.63],'FT-ELW':[.75,.88],
// FINAL THIRD — box row (x: 0.835–1.00)
'FT-BRW':[.92,.13],'FT-BRC':[.92,.38],'FT-BLC':[.92,.63],'FT-BLW':[.92,.88],
};

// Determine which section a coordinate [x,y] falls in (for attacking-right team)
window.coordToSection = function(x,y){
  const col = x<.165?'D':x<.33?'H':x<.50?'D':x<.67?'H':x<.835?'E':'B';
  const third = x<.33?'OT':x<.67?'MT':'FT';
  const side = y<.25?'RW':y<.50?'RC':y<.75?'LC':'LW';
  return third+'-'+col+side;
};

// 60 situation trigger IDs (20 core + 40 extra)
window.TRIGGERS = [
  // Core 20
  'gk_OT_DLC',   'cb_OT_HCC',   'lb_OT_HLW',   'rb_OT_HRW',
  'dm_MT_DCC',   'cm2_MT_HLC',  'cm1_MT_HRC',  'lb_MT_HLW',
  'rb_MT_HRW',   'lw_FT_ELW',   'rw_FT_ERW',   'cm2_FT_ELC',
  'cm1_FT_ERC',  'st_FT_ECC',   'lw_FT_BLW',   'rw_FT_BRW',
  'st_FT_BCC',   'trans_counter','sp_corner_l', 'sp_corner_r',
  // Extra 40
  'lb_FT_BLW',   'lb_presses_mid','lb_recycles', 'lb_cross_field',
  'rb_FT_BRW',   'rb_presses_mid','rb_recycles', 'rb_cross_field',
  'cb1_MT_HCC',  'cb2_MT_HCC',  'cb_switches',  'cb_recovery',
  'dm_FT_ECC',   'dm_wide_l',   'dm_wide_r',    'dm_deep',
  'dm_FT_BCC',   'cm1_tracks_back','cm2_tracks_back','cm1_wide_run',
  'cm2_wide_run','cm_onetwo',   'st_OT_HCC',    'st_MT_DCC',
  'lw_tracks_back','lw_cuts_central','rw_tracks_back','rw_cuts_central',
  'lw_OT_HLC',   'rw_OT_HRC',   'lw_MT_HRC',    'rw_MT_HLC',
  'cm1_OT_HLC',  'cm2_OT_HRC',  'dm_OT_HLW',   'cb1_FT_ERC',
  'cb2_FT_ELC',  'lb_MT_DRC',   'rb_MT_DLC',    'st_drifts',
];
