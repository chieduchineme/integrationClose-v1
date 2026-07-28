// ST — Striker situation responses
typeof SITU==='undefined'&&(window.SITU={});
SITU.st={
gk_OT_DLC:   {atk:{dir:['MT-HLC','MT-HLC','FT-ELC'],pos:['MT-HLC','MT-HRC','FT-ELC']},def:{press:['FT-ELC','FT-ELC','MT-HLC'],block:['MT-HLC','MT-HLC','FT-ELC']}},
cb_OT_HCC:   {atk:{dir:['MT-HLC','FT-ELC','FT-ELC'],pos:['MT-HRC','MT-HLC','FT-ELC']},def:{press:['FT-ELC','FT-ELC','MT-HLC'],block:['MT-HLC','MT-HLC','FT-ELC']}},
lb_OT_HLW:   {atk:{dir:['MT-HLC','FT-ELC','MT-HLC'],pos:['MT-HLC','MT-HRC','FT-ELC']},def:{press:['FT-ELC','FT-ELC','MT-HLC'],block:['MT-HLC','MT-HLC','MT-HLC']}},
rb_OT_HRW:   {atk:{dir:['MT-HRC','FT-ERC','MT-HLC'],pos:['MT-HLC','MT-HRC','FT-ERC']},def:{press:['FT-ERC','FT-ELC','MT-HLC'],block:['MT-HRC','MT-HLC','MT-HLC']}},
dm_MT_DCC:   {atk:{dir:['FT-ELC','FT-ELC','FT-ERC'],pos:['MT-HLC','FT-ELC','FT-ELC']},def:{press:['FT-ELC','FT-ELC','MT-HLC'],block:['MT-HLC','MT-HLC','FT-ELC']}},
cm2_MT_HLC:  {atk:{dir:['FT-ELC','FT-BLC','FT-ELC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['FT-ELC','FT-BLC','MT-HLC'],block:['MT-HLC','FT-ELC','MT-HLC']}},
cm1_MT_HRC:  {atk:{dir:['FT-ERC','FT-BRC','FT-ELC'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['FT-ERC','FT-BLC','MT-HLC'],block:['MT-HLC','FT-ERC','MT-HLC']}},
lb_MT_HLW:   {atk:{dir:['FT-ELC','FT-BLC','FT-ELC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['FT-ELC','FT-BLC','MT-HLC'],block:['MT-HLC','FT-ELC','MT-HLC']}},
rb_MT_HRW:   {atk:{dir:['FT-ERC','FT-BRC','FT-ELC'],pos:['MT-HRC','FT-ERC','FT-BRC']},def:{press:['FT-ERC','FT-BLC','MT-HLC'],block:['MT-HLC','FT-ERC','MT-HLC']}},
lw_FT_ELW:   {atk:{dir:['FT-ELC','FT-BLC','FT-BRC'],pos:['FT-ELC','FT-BLC','FT-BRC']},def:{press:['FT-ELC','FT-ELC','MT-HLC'],block:['MT-HLC','FT-ELC','MT-HLC']}},
rw_FT_ERW:   {atk:{dir:['FT-ERC','FT-BRC','FT-BLC'],pos:['FT-ERC','FT-BRC','FT-BLC']},def:{press:['FT-ERC','FT-ELC','MT-HLC'],block:['MT-HLC','FT-ERC','MT-HLC']}},
cm2_FT_ELC:  {atk:{dir:['FT-BLC','FT-BRC','FT-ELC'],pos:['FT-ELC','FT-BLC','FT-BRC']},def:{press:['FT-ELC','FT-BLC','MT-HLC'],block:['MT-HLC','FT-ELC','MT-HLC']}},
cm1_FT_ERC:  {atk:{dir:['FT-BRC','FT-BLC','FT-ERC'],pos:['FT-ERC','FT-BRC','FT-BLC']},def:{press:['FT-ERC','FT-BLC','MT-HLC'],block:['MT-HLC','FT-ERC','MT-HLC']}},
// ST drops to link play
st_FT_ECC:   {atk:{dir:['FT-ELC','FT-ERC','MT-HLC'],pos:['FT-ELC','MT-HLC','FT-ERC']},def:{press:['FT-ELC','FT-ERC','MT-HLC'],block:['MT-HLC','FT-ELC','FT-ERC']}},
lw_FT_BLW:   {atk:{dir:['FT-BLC','FT-BRC','FT-ELC'],pos:['FT-BLC','FT-ELC','FT-BRC']},def:{press:['FT-ELC','FT-BLC','MT-HLC'],block:['FT-ELC','MT-HLC','FT-ELC']}},
rw_FT_BRW:   {atk:{dir:['FT-BRC','FT-BLC','FT-ERC'],pos:['FT-BRC','FT-ERC','FT-BLC']},def:{press:['FT-ERC','FT-BLC','MT-HLC'],block:['FT-ERC','MT-HLC','FT-ERC']}},
// ST makes central box run
st_FT_BCC:   {atk:{dir:['FT-BLC','FT-BRC','FT-ELC'],pos:['FT-BLC','FT-BRC','FT-ELC']},def:{press:['FT-ELC','FT-BLC','MT-HLC'],block:['FT-ELC','FT-ERC','MT-HLC']}},
trans_counter:{atk:{dir:['FT-ELC','FT-BLC','FT-BRC'],pos:['MT-HLC','FT-ELC','FT-BLC']},def:{press:['FT-ELC','FT-ELC','MT-HLC'],block:['MT-HLC','MT-HLC','FT-ELC']}},
sp_corner_l: {atk:{dir:['FT-BLC','FT-BRC','FT-ELC'],pos:['FT-BLC','FT-BRC','FT-ELC']},def:{press:['FT-ELC','MT-HLC','MT-HLC'],block:['MT-HLC','FT-ELC','MT-HLC']}},
sp_corner_r: {atk:{dir:['FT-BRC','FT-BLC','FT-ERC'],pos:['FT-BRC','FT-BLC','FT-ERC']},def:{press:['FT-ERC','MT-HLC','MT-HLC'],block:['MT-HLC','FT-ERC','MT-HLC']}},
};
