// RB — Right Back situation responses
typeof SITU==='undefined'&&(window.SITU={});
SITU.rb={
// Trigger: [idx0,idx1,idx2] per strategy — RB's own target section
gk_OT_DLC:   {atk:{dir:['OT-HRW','OT-DRW','MT-DRW'],pos:['OT-DRW','OT-HRW','MT-DRW']},def:{press:['MT-DRW','MT-HRW','FT-ERW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
cb_OT_HCC:   {atk:{dir:['OT-HRW','MT-DRW','MT-HRW'],pos:['OT-HRW','OT-HRW','MT-DRW']},def:{press:['MT-DRW','MT-HRW','FT-ERW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
lb_OT_HLW:   {atk:{dir:['OT-HRW','MT-DRW','MT-HRW'],pos:['OT-HRW','MT-DRW','MT-DRW']},def:{press:['MT-DRW','MT-HRW','FT-ERW'],block:['OT-HRW','OT-HRW','OT-DRW']}},
// RB is the actor — 3 choices: overlap, hold, cut in
rb_OT_HRW:   {atk:{dir:['OT-HRW','MT-DRW','MT-DRW'],pos:['OT-DRW','OT-HRW','MT-DRW']},def:{press:['OT-HRW','MT-DRW','OT-DRW'],block:['OT-DRW','OT-HRW','OT-DRW']}},
dm_MT_DCC:   {atk:{dir:['MT-DRW','MT-HRW','MT-HRW'],pos:['OT-HRW','MT-DRW','MT-HRW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['OT-HRW','MT-DRW','MT-DRW']}},
cm2_MT_HLC:  {atk:{dir:['MT-DRW','MT-HRW','FT-ERW'],pos:['MT-DRW','MT-DRW','MT-HRW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['MT-DRW','OT-HRW','MT-DRW']}},
cm1_MT_HRC:  {atk:{dir:['MT-HRW','FT-ERW','FT-ERW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-DRW','MT-DRW','OT-HRW']}},
lb_MT_HLW:   {atk:{dir:['MT-DRW','MT-HRW','FT-ERW'],pos:['MT-DRW','MT-HRW','MT-HRW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['MT-DRW','MT-DRW','OT-HRW']}},
// RB overlapping in mid-high-right — RB is actor
rb_MT_HRW:   {atk:{dir:['MT-HRW','FT-ERW','FT-BRW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','OT-HRW','MT-DRW']}},
lw_FT_ELW:   {atk:{dir:['MT-HRW','FT-ERW','MT-DRW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['MT-HRW','FT-ERW','FT-ERW'],block:['MT-DRW','OT-HRW','MT-DRW']}},
rw_FT_ERW:   {atk:{dir:['FT-ERW','FT-BRW','MT-HRW'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-DRW','MT-HRW','OT-HRW']}},
cm2_FT_ELC:  {atk:{dir:['MT-HRW','FT-ERW','FT-ERW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['MT-DRW','OT-HRW','MT-DRW']}},
cm1_FT_ERC:  {atk:{dir:['FT-ERW','FT-BRW','FT-ERW'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-DRW','MT-HRW','OT-HRW']}},
st_FT_ECC:   {atk:{dir:['MT-HRW','FT-ERW','FT-BRW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['MT-DRW','MT-DRW','OT-HRW']}},
lw_FT_BLW:   {atk:{dir:['MT-HRW','FT-BRW','FT-ERW'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','MT-DRW','OT-HRW']}},
rw_FT_BRW:   {atk:{dir:['FT-BRW','FT-ERW','MT-HRW'],pos:['FT-ERW','FT-BRW','MT-HRW']},def:{press:['MT-DRW','OT-HRW','MT-DRW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
st_FT_BCC:   {atk:{dir:['MT-HRW','FT-ERW','FT-BRW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
trans_counter:{atk:{dir:['MT-HRW','FT-ERW','FT-BRW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['OT-HRW','MT-DRW','OT-DRW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
sp_corner_l: {atk:{dir:['MT-HRW','MT-DRW','OT-HRW'],pos:['MT-DRW','MT-HRW','OT-HRW']},def:{press:['MT-DRW','MT-HRW','FT-ERW'],block:['MT-DRW','OT-HRW','OT-HRW']}},
sp_corner_r: {atk:{dir:['FT-ERW','FT-BRW','MT-HRW'],pos:['FT-BRW','FT-ERW','MT-HRW']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
};
