// LB — Left Back situation responses
typeof SITU==='undefined'&&(window.SITU={});
SITU.lb={
gk_OT_DLC:   {atk:{dir:['OT-HLW','OT-DLW','MT-DLW'],pos:['OT-DLW','OT-HLW','MT-DLW']},def:{press:['MT-DLW','MT-HLW','FT-ELW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
cb_OT_HCC:   {atk:{dir:['OT-HLW','MT-DLW','MT-HLW'],pos:['OT-HLW','OT-HLW','MT-DLW']},def:{press:['MT-DLW','MT-HLW','FT-ELW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
// LB is actor — 3 choices: safe pass back/short, carry forward, switch right
lb_OT_HLW:   {atk:{dir:['OT-HLW','MT-DLW','MT-DLW'],pos:['OT-HLW','OT-HLW','MT-DLW']},def:{press:['OT-HLW','MT-DLW','OT-DLW'],block:['OT-DLW','OT-HLW','OT-DLW']}},
rb_OT_HRW:   {atk:{dir:['OT-HLW','MT-DLW','MT-HLW'],pos:['OT-HLW','MT-DLW','MT-DLW']},def:{press:['MT-DLW','MT-HLW','FT-ELW'],block:['OT-HLW','OT-HLW','OT-DLW']}},
dm_MT_DCC:   {atk:{dir:['MT-DLW','MT-HLW','MT-HLW'],pos:['OT-HLW','MT-DLW','MT-HLW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['OT-HLW','MT-DLW','MT-DLW']}},
cm2_MT_HLC:  {atk:{dir:['MT-DLW','MT-HLW','FT-ELW'],pos:['MT-DLW','MT-DLW','MT-HLW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-DLW','OT-HLW','MT-DLW']}},
cm1_MT_HRC:  {atk:{dir:['MT-DLW','MT-HLW','MT-DLW'],pos:['OT-HLW','MT-DLW','MT-HLW']},def:{press:['MT-HLW','MT-DLW','OT-HLW'],block:['OT-HLW','OT-HLW','MT-DLW']}},
lb_MT_HLW:   {atk:{dir:['MT-HLW','FT-ELW','FT-BLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-HLW','MT-DLW']}},
rb_MT_HRW:   {atk:{dir:['MT-DLW','MT-HLW','FT-ELW'],pos:['MT-DLW','MT-HLW','MT-HLW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-DLW','OT-HLW','MT-DLW']}},
lw_FT_ELW:   {atk:{dir:['MT-HLW','FT-ELW','FT-BLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-HLW','FT-ELW','FT-ELW'],block:['MT-DLW','OT-HLW','MT-DLW']}},
rw_FT_ERW:   {atk:{dir:['MT-HLW','MT-DLW','FT-ELW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-DLW','OT-HLW','MT-DLW']}},
cm2_FT_ELC:  {atk:{dir:['MT-HLW','FT-ELW','MT-DLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-DLW','OT-HLW','OT-HLW']}},
cm1_FT_ERC:  {atk:{dir:['MT-HLW','MT-DLW','FT-ELW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-HLW','MT-DLW','OT-HLW'],block:['OT-HLW','OT-HLW','MT-DLW']}},
st_FT_ECC:   {atk:{dir:['MT-HLW','FT-ELW','FT-BLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-DLW','OT-HLW','OT-HLW']}},
lw_FT_BLW:   {atk:{dir:['FT-ELW','FT-BLW','MT-HLW'],pos:['MT-HLW','FT-ELW','FT-BLW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
rw_FT_BRW:   {atk:{dir:['MT-HLW','MT-DLW','FT-ELW'],pos:['MT-HLW','FT-ELW','MT-DLW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
st_FT_BCC:   {atk:{dir:['MT-HLW','FT-ELW','FT-BLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
trans_counter:{atk:{dir:['MT-HLW','FT-ELW','FT-BLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['OT-HLW','MT-DLW','OT-DLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
sp_corner_l: {atk:{dir:['FT-ELW','FT-BLW','MT-HLW'],pos:['FT-BLW','FT-ELW','MT-HLW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
sp_corner_r: {atk:{dir:['MT-HLW','MT-DLW','OT-HLW'],pos:['MT-DLW','MT-HLW','OT-HLW']},def:{press:['MT-DLW','MT-HLW','FT-ELW'],block:['MT-DLW','OT-HLW','OT-HLW']}},
};
