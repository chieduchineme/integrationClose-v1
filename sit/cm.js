// CM — Central Midfielders situation responses
// cm1 = right-sided CM (index 6), cm2 = left-sided CM (index 7)
typeof SITU==='undefined'&&(window.SITU={});
SITU.cm1={
gk_OT_DLC:   {atk:{dir:['MT-DRC','MT-HRC','FT-ERC'],pos:['MT-DRC','MT-DRC','MT-HRC']},def:{press:['MT-HRC','FT-ERC','MT-HRC'],block:['MT-DRC','MT-DRC','OT-HRC']}},
cb_OT_HCC:   {atk:{dir:['MT-DRC','MT-HRC','FT-ERC'],pos:['MT-DRC','MT-DRC','MT-HRC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
lb_OT_HLW:   {atk:{dir:['MT-DRC','MT-HRC','MT-HRC'],pos:['MT-DRC','MT-DRC','MT-HRC']},def:{press:['MT-HRC','MT-DRC','OT-HRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
rb_OT_HRW:   {atk:{dir:['MT-DRC','MT-HRC','FT-ERC'],pos:['MT-DRC','MT-DRC','MT-HRC']},def:{press:['MT-HRC','FT-ERC','MT-HRC'],block:['MT-DRC','MT-DRC','OT-HRC']}},
dm_MT_DCC:   {atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['MT-DRC','MT-HRC','FT-ERC']},def:{press:['MT-HRC','FT-ERC','FT-BRC'],block:['MT-DRC','MT-DRC','OT-HRC']}},
cm2_MT_HLC:  {atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['MT-DRC','MT-HRC','FT-ERC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
// CM1 is actor — drives right
cm1_MT_HRC:  {atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['MT-DRC','MT-HRC','FT-ERC']},def:{press:['MT-DRC','MT-HRC','OT-HRC'],block:['OT-HRC','MT-DRC','OT-HRC']}},
lb_MT_HLW:   {atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['MT-DRC','MT-HRC','FT-ERC']},def:{press:['MT-HRC','MT-DRC','OT-HRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
rb_MT_HRW:   {atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['MT-DRC','MT-HRC','FT-ERC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
lw_FT_ELW:   {atk:{dir:['FT-ERC','FT-BRC','MT-HRC'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
rw_FT_ERW:   {atk:{dir:['FT-ERC','FT-BRC','FT-ERW'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','MT-HRC','OT-HRC']}},
cm2_FT_ELC:  {atk:{dir:['FT-ERC','FT-BRC','MT-HRC'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','OT-HRC','MT-DRC']}},
// CM1 in final third
cm1_FT_ERC:  {atk:{dir:['FT-ERC','FT-BRC','FT-BLC'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['MT-DRC','OT-HRC','MT-DRC'],block:['OT-HRC','MT-DRC','OT-HRC']}},
st_FT_ECC:   {atk:{dir:['FT-ERC','FT-BRC','MT-HRC'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['MT-HRC','FT-ERC','MT-DRC'],block:['MT-DRC','MT-HRC','OT-HRC']}},
lw_FT_BLW:   {atk:{dir:['FT-BRC','FT-ERC','MT-HRC'],pos:['FT-ERC','FT-BRC','MT-HRC']},def:{press:['MT-DRC','OT-HRC','OT-HRC'],block:['OT-HRC','MT-DRC','OT-HRC']}},
rw_FT_BRW:   {atk:{dir:['FT-BRC','FT-ERC','FT-ELC'],pos:['FT-ERC','FT-BRC','MT-HRC']},def:{press:['MT-DRC','OT-HRC','OT-HRC'],block:['OT-HRC','MT-DRC','OT-HRC']}},
st_FT_BCC:   {atk:{dir:['FT-BRC','FT-ERC','FT-ELC'],pos:['FT-ERC','FT-BRC','FT-BLC']},def:{press:['MT-DRC','OT-HRC','MT-DRC'],block:['OT-HRC','OT-DRC','OT-HRC']}},
trans_counter:{atk:{dir:['MT-HRC','FT-ERC','FT-BRC'],pos:['MT-DRC','MT-HRC','FT-ERC']},def:{press:['OT-HRC','MT-DRC','OT-HRC'],block:['OT-HRC','OT-DRC','MT-DRC']}},
sp_corner_l: {atk:{dir:['FT-ERC','FT-BRC','MT-HRC'],pos:['FT-BRC','FT-ERC','MT-HRC']},def:{press:['MT-DRC','OT-HRC','MT-DRC'],block:['OT-HRC','MT-DRC','OT-HRC']}},
sp_corner_r: {atk:{dir:['FT-BRC','FT-ERC','MT-HRC'],pos:['FT-BRC','FT-ERC','MT-HRC']},def:{press:['MT-DRC','OT-HRC','MT-DRC'],block:['OT-HRC','MT-DRC','OT-HRC']}},
};
SITU.cm2={
gk_OT_DLC:   {atk:{dir:['MT-DLC','MT-HLC','FT-ELC'],pos:['MT-DLC','MT-DLC','MT-HLC']},def:{press:['MT-HLC','FT-ELC','MT-HLC'],block:['MT-DLC','MT-DLC','OT-HLC']}},
cb_OT_HCC:   {atk:{dir:['MT-DLC','MT-HLC','FT-ELC'],pos:['MT-DLC','MT-DLC','MT-HLC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
lb_OT_HLW:   {atk:{dir:['MT-DLC','MT-HLC','FT-ELC'],pos:['MT-DLC','MT-DLC','MT-HLC']},def:{press:['MT-HLC','FT-ELC','MT-HLC'],block:['MT-DLC','MT-DLC','OT-HLC']}},
rb_OT_HRW:   {atk:{dir:['MT-DLC','MT-HLC','MT-HLC'],pos:['MT-DLC','MT-DLC','MT-HLC']},def:{press:['MT-HLC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
dm_MT_DCC:   {atk:{dir:['MT-HLC','FT-ELC','FT-BLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['MT-HLC','FT-ELC','FT-BLC'],block:['MT-DLC','MT-DLC','OT-HLC']}},
// CM2 is actor — drives left
cm2_MT_HLC:  {atk:{dir:['MT-HLC','FT-ELC','FT-BLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['MT-DLC','MT-HLC','OT-HLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
cm1_MT_HRC:  {atk:{dir:['MT-HLC','FT-ELC','FT-BLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['MT-HLC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
lb_MT_HLW:   {atk:{dir:['MT-HLC','FT-ELC','FT-BLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
rb_MT_HRW:   {atk:{dir:['MT-HLC','FT-ELC','MT-HLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['MT-HLC','MT-DLC','OT-HLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
lw_FT_ELW:   {atk:{dir:['FT-ELC','FT-BLC','FT-ELW'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
rw_FT_ERW:   {atk:{dir:['FT-ELC','FT-BLC','MT-HLC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','MT-HLC','OT-HLC']}},
// CM2 in final third
cm2_FT_ELC:  {atk:{dir:['FT-ELC','FT-BLC','FT-BRC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['MT-DLC','OT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
cm1_FT_ERC:  {atk:{dir:['FT-ELC','FT-BLC','MT-HLC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','OT-HLC','MT-DLC']}},
st_FT_ECC:   {atk:{dir:['FT-ELC','FT-BLC','MT-HLC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['MT-HLC','FT-ELC','MT-DLC'],block:['MT-DLC','MT-HLC','OT-HLC']}},
lw_FT_BLW:   {atk:{dir:['FT-BLC','FT-ELC','FT-ERC'],pos:['FT-ELC','FT-BLC','MT-HLC']},def:{press:['MT-DLC','OT-HLC','OT-HLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
rw_FT_BRW:   {atk:{dir:['FT-BLC','FT-ELC','MT-HLC'],pos:['FT-ELC','FT-BLC','MT-HLC']},def:{press:['MT-DLC','OT-HLC','OT-HLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
st_FT_BCC:   {atk:{dir:['FT-BLC','FT-ELC','FT-ERC'],pos:['FT-ELC','FT-BLC','FT-BRC']},def:{press:['MT-DLC','OT-HLC','MT-DLC'],block:['OT-HLC','OT-DLC','OT-HLC']}},
trans_counter:{atk:{dir:['MT-HLC','FT-ELC','FT-BLC'],pos:['MT-DLC','MT-HLC','FT-ELC']},def:{press:['OT-HLC','MT-DLC','OT-HLC'],block:['OT-HLC','OT-DLC','MT-DLC']}},
sp_corner_l: {atk:{dir:['FT-BLC','FT-ELC','MT-HLC'],pos:['FT-BLC','FT-ELC','MT-HLC']},def:{press:['MT-DLC','OT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
sp_corner_r: {atk:{dir:['FT-ELC','FT-BLC','MT-HLC'],pos:['FT-BLC','FT-ELC','MT-HLC']},def:{press:['MT-DLC','OT-HLC','MT-DLC'],block:['OT-HLC','MT-DLC','OT-HLC']}},
};
