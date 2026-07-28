// DM — Defensive Midfielder situation responses
typeof SITU==='undefined'&&(window.SITU={});
SITU.dm={
gk_OT_DLC:   {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','MT-DLC'],block:['OT-HLC','OT-HLC','MT-DLC']}},
cb_OT_HCC:   {atk:{dir:['OT-HLC','MT-DLC','MT-DLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','MT-DLC'],block:['OT-HLC','OT-HLC','MT-DLC']}},
lb_OT_HLW:   {atk:{dir:['OT-HLC','OT-HLC','MT-DLC'],pos:['OT-HLC','OT-HLC','OT-HLC']},def:{press:['MT-DLC','MT-DLC','OT-HLC'],block:['OT-HLC','OT-HLC','OT-HLC']}},
rb_OT_HRW:   {atk:{dir:['OT-HRC','OT-HLC','MT-DRC'],pos:['OT-HLC','OT-HRC','MT-DLC']},def:{press:['MT-DRC','MT-DLC','OT-HLC'],block:['OT-HLC','OT-HLC','OT-HRC']}},
// DM is actor in mid-third center
dm_MT_DCC:   {atk:{dir:['MT-DLC','MT-HLC','MT-DRC'],pos:['MT-DLC','MT-DLC','MT-HLC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
cm2_MT_HLC:  {atk:{dir:['MT-DLC','OT-HLC','MT-HLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
cm1_MT_HRC:  {atk:{dir:['MT-DRC','OT-HLC','MT-HRC'],pos:['OT-HLC','MT-DRC','MT-DLC']},def:{press:['MT-DRC','MT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
lb_MT_HLW:   {atk:{dir:['MT-DLC','OT-HLC','MT-DLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
rb_MT_HRW:   {atk:{dir:['MT-DRC','OT-HLC','MT-DRC'],pos:['OT-HLC','MT-DRC','MT-DLC']},def:{press:['MT-DRC','MT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
lw_FT_ELW:   {atk:{dir:['MT-HLC','MT-DLC','MT-HLC'],pos:['MT-DLC','MT-HLC','MT-HLC']},def:{press:['MT-HLC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
rw_FT_ERW:   {atk:{dir:['MT-HRC','MT-DLC','MT-HLC'],pos:['MT-DLC','MT-HRC','MT-HLC']},def:{press:['MT-HRC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
cm2_FT_ELC:  {atk:{dir:['MT-HLC','MT-DLC','MT-HLC'],pos:['MT-DLC','MT-HLC','MT-HLC']},def:{press:['MT-HLC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
cm1_FT_ERC:  {atk:{dir:['MT-HRC','MT-DLC','MT-HLC'],pos:['MT-DLC','MT-HRC','MT-HLC']},def:{press:['MT-HRC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
st_FT_ECC:   {atk:{dir:['MT-HLC','MT-DLC','MT-HLC'],pos:['MT-DLC','MT-HLC','MT-HLC']},def:{press:['MT-HLC','MT-DLC','MT-DLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
lw_FT_BLW:   {atk:{dir:['MT-HLC','MT-HLC','MT-DLC'],pos:['MT-DLC','MT-HLC','MT-DLC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
rw_FT_BRW:   {atk:{dir:['MT-HRC','MT-HLC','MT-DLC'],pos:['MT-DLC','MT-HRC','MT-DLC']},def:{press:['MT-HRC','FT-ERC','MT-DLC'],block:['MT-DLC','OT-HLC','OT-HLC']}},
st_FT_BCC:   {atk:{dir:['MT-HLC','FT-ELC','MT-HLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
trans_counter:{atk:{dir:['MT-DLC','MT-HLC','FT-ELC'],pos:['MT-DLC','MT-HLC','MT-HLC']},def:{press:['OT-HLC','MT-DLC','OT-HLC'],block:['OT-HLC','OT-HLC','MT-DLC']}},
sp_corner_l: {atk:{dir:['MT-HLC','FT-ELC','MT-HLC'],pos:['MT-HLC','MT-DLC','MT-HLC']},def:{press:['MT-DLC','OT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
sp_corner_r: {atk:{dir:['MT-HRC','FT-ERC','MT-HLC'],pos:['MT-HLC','MT-DRC','MT-HLC']},def:{press:['MT-DLC','OT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
};
