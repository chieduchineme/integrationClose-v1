// LW — Left Winger situation responses
typeof SITU==='undefined'&&(window.SITU={});
SITU.lw={
gk_OT_DLC:   {atk:{dir:['MT-HLW','FT-ELW','FT-ELW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['FT-ERC','MT-HLC','MT-HLW'],block:['MT-HLW','MT-DLW','MT-HLW']}},
cb_OT_HCC:   {atk:{dir:['MT-HLW','FT-ELW','FT-ELW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['FT-ERC','MT-HLC','MT-HLW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
lb_OT_HLW:   {atk:{dir:['FT-ELW','MT-HLW','MT-HLW'],pos:['MT-HLW','FT-ELW','MT-HLW']},def:{press:['FT-ERC','MT-HRC','MT-HLW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
rb_OT_HRW:   {atk:{dir:['MT-HLW','FT-ELW','MT-HLW'],pos:['MT-DLW','MT-HLW','FT-ELW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
dm_MT_DCC:   {atk:{dir:['FT-ELW','FT-ELW','MT-HLW'],pos:['MT-HLW','FT-ELW','FT-ELW']},def:{press:['FT-ERC','MT-HLC','FT-ELW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
cm2_MT_HLC:  {atk:{dir:['FT-ELW','FT-BLW','MT-HLW'],pos:['MT-HLW','FT-ELW','FT-BLW']},def:{press:['MT-HLW','FT-ELW','MT-DLW'],block:['MT-HLW','MT-HLW','MT-DLW']}},
cm1_MT_HRC:  {atk:{dir:['FT-ELW','FT-BLW','FT-ELC'],pos:['MT-HLW','FT-ELW','FT-BLW']},def:{press:['FT-ERC','MT-HRC','FT-ELW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
lb_MT_HLW:   {atk:{dir:['FT-ELW','FT-BLW','FT-ELC'],pos:['MT-HLW','FT-ELW','FT-BLW']},def:{press:['FT-ERC','MT-HLC','FT-ELW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
rb_MT_HRW:   {atk:{dir:['FT-ELW','FT-BLW','MT-HLW'],pos:['MT-HLW','FT-ELW','FT-BLW']},def:{press:['FT-ERC','MT-HLC','FT-ELW'],block:['MT-HLW','MT-DLW','MT-DLW']}},
// LW enters final third
lw_FT_ELW:   {atk:{dir:['FT-ELW','FT-BLW','FT-ELC'],pos:['FT-ELW','MT-HLW','FT-BLW']},def:{press:['MT-DLW','OT-HLW','MT-HLW'],block:['OT-HLW','MT-DLW','OT-HLW']}},
rw_FT_ERW:   {atk:{dir:['FT-ELW','FT-BLW','FT-ERC'],pos:['FT-ELW','FT-BLW','MT-HLW']},def:{press:['FT-ELW','MT-HLW','MT-DLW'],block:['MT-HLW','MT-DLW','OT-HLW']}},
cm2_FT_ELC:  {atk:{dir:['FT-ELW','FT-BLW','MT-HLW'],pos:['FT-ELW','FT-BLW','MT-HLW']},def:{press:['FT-ELW','MT-HLW','MT-DLW'],block:['MT-HLW','MT-DLW','OT-HLW']}},
cm1_FT_ERC:  {atk:{dir:['FT-BLW','FT-ELW','FT-BLC'],pos:['FT-ELW','FT-BLW','MT-HLW']},def:{press:['FT-ELW','MT-HLW','MT-DLW'],block:['MT-HLW','MT-DLW','OT-HLW']}},
st_FT_ECC:   {atk:{dir:['FT-ELW','FT-BLW','FT-BLC'],pos:['FT-ELW','FT-BLW','MT-HLW']},def:{press:['FT-ELW','MT-HLW','MT-DLW'],block:['MT-HLW','MT-DLW','OT-HLW']}},
// LW takes the corner from left
lw_FT_BLW:   {atk:{dir:['FT-BLW','FT-ELW','FT-BLW'],pos:['FT-BLW','FT-ELW','FT-BLC']},def:{press:['MT-DLW','OT-HLW','MT-DLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
rw_FT_BRW:   {atk:{dir:['FT-BLW','FT-ELW','FT-BLC'],pos:['FT-ELW','FT-BLW','FT-BLC']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','MT-DLW','OT-HLW']}},
st_FT_BCC:   {atk:{dir:['FT-BLW','FT-BLC','FT-ELW'],pos:['FT-ELW','FT-BLW','FT-BLC']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','MT-DLW','OT-HLW']}},
trans_counter:{atk:{dir:['FT-ELW','FT-BLW','MT-HLW'],pos:['MT-HLW','FT-ELW','FT-BLW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-DLW','MT-DLW']}},
sp_corner_l: {atk:{dir:['FT-BLW','FT-ELW','FT-BLW'],pos:['FT-BLW','FT-ELW','FT-BLW']},def:{press:['MT-DLW','OT-HLW','OT-HLW'],block:['OT-HLW','OT-DLW','OT-HLW']}},
sp_corner_r: {atk:{dir:['MT-HLW','MT-DLW','OT-HLW'],pos:['MT-DLW','MT-HLW','OT-HLW']},def:{press:['MT-DLW','MT-HLW','FT-ELW'],block:['MT-DLW','OT-HLW','OT-HLW']}},
};
