// CB — Centre Back situation responses (covers both CB1 right and CB2 left)
// cb1 = right-sided CB (index 2), cb2 = left-sided CB (index 3)
typeof SITU==='undefined'&&(window.SITU={});
// CB1 (right-sided)
SITU.cb1={
gk_OT_DLC:   {atk:{dir:['OT-DRC','OT-HRC','OT-DRC'],pos:['OT-DRC','OT-HRC','OT-DRC']},def:{press:['OT-HRC','MT-DRC','OT-HRC'],block:['OT-DRC','OT-DRC','OT-HRC']}},
// CB is actor — carries forward
cb_OT_HCC:   {atk:{dir:['OT-HRC','MT-DRC','MT-HRC'],pos:['OT-HRC','OT-HRC','MT-DRC']},def:{press:['OT-HRC','MT-DRC','OT-DRC'],block:['OT-DRC','OT-HRC','OT-DRC']}},
lb_OT_HLW:   {atk:{dir:['OT-HRC','OT-DRC','OT-HRC'],pos:['OT-DRC','OT-HRC','OT-HRC']},def:{press:['OT-HRC','MT-DRC','OT-HRC'],block:['OT-DRC','OT-DRC','OT-HRC']}},
rb_OT_HRW:   {atk:{dir:['OT-HRC','OT-DRC','OT-HRC'],pos:['OT-DRC','OT-HRC','OT-HRC']},def:{press:['OT-HRC','MT-DRC','OT-HRC'],block:['OT-DRC','OT-DRC','OT-HRC']}},
dm_MT_DCC:   {atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-DRC','OT-HRC','MT-DRC']},def:{press:['OT-HRC','MT-DRC','MT-HRC'],block:['OT-DRC','OT-HRC','OT-HRC']}},
cm2_MT_HLC:  {atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-HRC','MT-DRC','MT-DRC']},def:{press:['OT-HRC','MT-DRC','MT-HRC'],block:['OT-DRC','OT-HRC','OT-DRC']}},
cm1_MT_HRC:  {atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-HRC','OT-HRC','MT-DRC']},def:{press:['OT-HRC','MT-DRC','MT-HRC'],block:['OT-DRC','OT-HRC','OT-DRC']}},
lb_MT_HLW:   {atk:{dir:['OT-HRC','MT-DRC','MT-DRC'],pos:['OT-HRC','OT-HRC','MT-DRC']},def:{press:['OT-HRC','MT-DRC','MT-HRC'],block:['OT-DRC','OT-HRC','OT-DRC']}},
rb_MT_HRW:   {atk:{dir:['OT-HRC','MT-DRC','MT-HRC'],pos:['OT-HRC','MT-DRC','MT-DRC']},def:{press:['OT-HRC','MT-DRC','OT-HRC'],block:['OT-DRC','OT-HRC','OT-DRC']}},
lw_FT_ELW:   {atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-HRC','OT-HRC','MT-DRC']},def:{press:['MT-DRC','MT-HRC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
rw_FT_ERW:   {atk:{dir:['OT-HRC','MT-DRC','MT-DRC'],pos:['OT-HRC','MT-DRC','MT-DRC']},def:{press:['MT-DRC','MT-HRC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
cm2_FT_ELC:  {atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-HRC','OT-HRC','MT-DRC']},def:{press:['MT-DRC','MT-HRC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
cm1_FT_ERC:  {atk:{dir:['OT-HRC','MT-DRC','MT-DRC'],pos:['OT-HRC','MT-DRC','MT-DRC']},def:{press:['MT-DRC','MT-HRC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
st_FT_ECC:   {atk:{dir:['OT-HRC','MT-DRC','MT-DRC'],pos:['OT-HRC','MT-DRC','MT-DRC']},def:{press:['MT-DRC','MT-HRC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
lw_FT_BLW:   {atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-HRC','OT-HRC','OT-HRC']},def:{press:['MT-HRC','FT-ERC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
rw_FT_BRW:   {atk:{dir:['OT-HRC','MT-DRC','MT-DRC'],pos:['OT-HRC','MT-DRC','OT-HRC']},def:{press:['MT-HRC','FT-ERC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
st_FT_BCC:   {atk:{dir:['MT-DRC','MT-HRC','OT-HRC'],pos:['OT-HRC','MT-DRC','MT-DRC']},def:{press:['MT-HRC','FT-ERC','OT-HRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
trans_counter:{atk:{dir:['OT-HRC','MT-DRC','OT-HRC'],pos:['OT-HRC','OT-HRC','OT-HRC']},def:{press:['OT-HRC','OT-DRC','OT-HRC'],block:['OT-DRC','OT-DRC','OT-HRC']}},
sp_corner_l: {atk:{dir:['MT-HRC','FT-ERC','OT-HRC'],pos:['FT-BRC','MT-HRC','OT-HRC']},def:{press:['OT-HRC','OT-DRC','OT-HRC'],block:['OT-DRC','OT-HRC','OT-HRC']}},
sp_corner_r: {atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['FT-BRC','FT-ERC','MT-HRC']},def:{press:['OT-HRC','OT-DRC','OT-HRC'],block:['OT-DRC','OT-HRC','OT-HRC']}},
};
// CB2 (left-sided) — mirrors CB1 with L/R swapped
SITU.cb2={
gk_OT_DLC:   {atk:{dir:['OT-DLC','OT-HLC','OT-DLC'],pos:['OT-DLC','OT-HLC','OT-DLC']},def:{press:['OT-HLC','MT-DLC','OT-HLC'],block:['OT-DLC','OT-DLC','OT-HLC']}},
cb_OT_HCC:   {atk:{dir:['OT-HLC','MT-DLC','MT-HLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['OT-HLC','MT-DLC','OT-DLC'],block:['OT-DLC','OT-HLC','OT-DLC']}},
lb_OT_HLW:   {atk:{dir:['OT-HLC','OT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','OT-HLC']},def:{press:['OT-HLC','MT-DLC','OT-HLC'],block:['OT-DLC','OT-DLC','OT-HLC']}},
rb_OT_HRW:   {atk:{dir:['OT-HLC','OT-DLC','OT-HLC'],pos:['OT-DLC','OT-HLC','OT-HLC']},def:{press:['OT-HLC','MT-DLC','OT-HLC'],block:['OT-DLC','OT-DLC','OT-HLC']}},
dm_MT_DCC:   {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-DLC','OT-HLC','MT-DLC']},def:{press:['OT-HLC','MT-DLC','MT-HLC'],block:['OT-DLC','OT-HLC','OT-HLC']}},
cm2_MT_HLC:  {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['OT-HLC','MT-DLC','MT-HLC'],block:['OT-DLC','OT-HLC','OT-DLC']}},
cm1_MT_HRC:  {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['OT-HLC','MT-DLC','MT-HLC'],block:['OT-DLC','OT-HLC','OT-DLC']}},
lb_MT_HLW:   {atk:{dir:['OT-HLC','MT-DLC','MT-HLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['OT-HLC','MT-DLC','OT-HLC'],block:['OT-DLC','OT-HLC','OT-DLC']}},
rb_MT_HRW:   {atk:{dir:['OT-HLC','MT-DLC','MT-DLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['OT-HLC','MT-DLC','MT-HLC'],block:['OT-DLC','OT-HLC','OT-DLC']}},
lw_FT_ELW:   {atk:{dir:['OT-HLC','MT-DLC','MT-DLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
rw_FT_ERW:   {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
cm2_FT_ELC:  {atk:{dir:['OT-HLC','MT-DLC','MT-DLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
cm1_FT_ERC:  {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
st_FT_ECC:   {atk:{dir:['OT-HLC','MT-DLC','MT-DLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
lw_FT_BLW:   {atk:{dir:['OT-HLC','MT-DLC','MT-DLC'],pos:['OT-HLC','MT-DLC','OT-HLC']},def:{press:['MT-HLC','FT-ELC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
rw_FT_BRW:   {atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','OT-HLC']},def:{press:['MT-HLC','FT-ELC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
st_FT_BCC:   {atk:{dir:['MT-DLC','MT-HLC','OT-HLC'],pos:['OT-HLC','MT-DLC','MT-DLC']},def:{press:['MT-HLC','FT-ELC','OT-HLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
trans_counter:{atk:{dir:['OT-HLC','MT-DLC','OT-HLC'],pos:['OT-HLC','OT-HLC','OT-HLC']},def:{press:['OT-HLC','OT-DLC','OT-HLC'],block:['OT-DLC','OT-DLC','OT-HLC']}},
sp_corner_l: {atk:{dir:['MT-HLC','FT-ELC','FT-BLC'],pos:['FT-BLC','FT-ELC','MT-HLC']},def:{press:['OT-HLC','OT-DLC','OT-HLC'],block:['OT-DLC','OT-HLC','OT-HLC']}},
sp_corner_r: {atk:{dir:['MT-HLC','FT-ELC','OT-HLC'],pos:['FT-BLC','MT-HLC','OT-HLC']},def:{press:['OT-HLC','OT-DLC','OT-HLC'],block:['OT-DLC','OT-HLC','OT-HLC']}},
};
