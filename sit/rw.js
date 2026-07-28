// RW — Right Winger situation responses
typeof SITU==='undefined'&&(window.SITU={});
SITU.rw={
gk_OT_DLC:   {atk:{dir:['MT-HRW','FT-ERW','FT-ERW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['FT-ELC','MT-HRC','MT-HRW'],block:['MT-HRW','MT-DRW','MT-HRW']}},
cb_OT_HCC:   {atk:{dir:['MT-HRW','FT-ERW','FT-ERW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['FT-ELC','MT-HRC','MT-HRW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
lb_OT_HLW:   {atk:{dir:['MT-HRW','FT-ERW','MT-HRW'],pos:['MT-DRW','MT-HRW','FT-ERW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
rb_OT_HRW:   {atk:{dir:['FT-ERW','MT-HRW','MT-HRW'],pos:['MT-HRW','FT-ERW','MT-HRW']},def:{press:['FT-ELC','MT-HLC','MT-HRW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
dm_MT_DCC:   {atk:{dir:['FT-ERW','FT-ERW','MT-HRW'],pos:['MT-HRW','FT-ERW','FT-ERW']},def:{press:['FT-ELC','MT-HRC','FT-ERW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
cm2_MT_HLC:  {atk:{dir:['FT-ERW','FT-BRW','MT-HRW'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['FT-ELC','MT-HLC','FT-ERW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
cm1_MT_HRC:  {atk:{dir:['FT-ERW','FT-BRW','FT-ERC'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['MT-HRW','FT-ERW','MT-DRW'],block:['MT-HRW','MT-HRW','MT-DRW']}},
lb_MT_HLW:   {atk:{dir:['FT-ERW','FT-BRW','MT-HRW'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['FT-ELC','MT-HLC','FT-ERW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
rb_MT_HRW:   {atk:{dir:['FT-ERW','FT-BRW','FT-ERC'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['FT-ELC','MT-HRC','FT-ERW'],block:['MT-HRW','MT-DRW','MT-DRW']}},
lw_FT_ELW:   {atk:{dir:['FT-ERW','FT-BRW','FT-ERC'],pos:['FT-ERW','FT-BRW','MT-HRW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-HRW','MT-DRW','OT-HRW']}},
// RW is actor — enters final third
rw_FT_ERW:   {atk:{dir:['FT-ERW','FT-BRW','FT-ERC'],pos:['FT-ERW','MT-HRW','FT-BRW']},def:{press:['MT-DRW','OT-HRW','MT-HRW'],block:['OT-HRW','MT-DRW','OT-HRW']}},
cm2_FT_ELC:  {atk:{dir:['FT-ERW','FT-BRW','MT-HRW'],pos:['FT-ERW','FT-BRW','MT-HRW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-HRW','MT-DRW','OT-HRW']}},
cm1_FT_ERC:  {atk:{dir:['FT-BRW','FT-ERW','FT-BRC'],pos:['FT-ERW','FT-BRW','MT-HRW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-HRW','MT-DRW','OT-HRW']}},
st_FT_ECC:   {atk:{dir:['FT-ERW','FT-BRW','FT-BRC'],pos:['FT-ERW','FT-BRW','MT-HRW']},def:{press:['FT-ERW','MT-HRW','MT-DRW'],block:['MT-HRW','MT-DRW','OT-HRW']}},
lw_FT_BLW:   {atk:{dir:['FT-BRW','FT-ERW','FT-BRC'],pos:['FT-ERW','FT-BRW','FT-BRC']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','MT-DRW','OT-HRW']}},
// RW near box
rw_FT_BRW:   {atk:{dir:['FT-BRW','FT-BRC','FT-ERW'],pos:['FT-BRW','FT-ERW','FT-BRC']},def:{press:['MT-DRW','OT-HRW','MT-DRW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
st_FT_BCC:   {atk:{dir:['FT-BRW','FT-BRC','FT-ERW'],pos:['FT-ERW','FT-BRW','FT-BRC']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','MT-DRW','OT-HRW']}},
trans_counter:{atk:{dir:['FT-ERW','FT-BRW','MT-HRW'],pos:['MT-HRW','FT-ERW','FT-BRW']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','OT-DRW','MT-DRW']}},
sp_corner_l: {atk:{dir:['MT-HRW','MT-DRW','OT-HRW'],pos:['MT-DRW','MT-HRW','OT-HRW']},def:{press:['MT-DRW','MT-HRW','FT-ERW'],block:['MT-DRW','OT-HRW','OT-HRW']}},
// RW takes the corner from right
sp_corner_r: {atk:{dir:['FT-BRW','FT-ERW','FT-BRW'],pos:['FT-BRW','FT-ERW','FT-BRW']},def:{press:['MT-DRW','OT-HRW','OT-HRW'],block:['OT-HRW','OT-DRW','OT-HRW']}},
};
