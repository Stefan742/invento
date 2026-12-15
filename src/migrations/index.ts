import * as migration_20261125_212424_initial from './20261125_212424_initial';
import * as migration_20261125_215641_orders_m3 from './20261125_215641_orders_m3';
import * as migration_20261126_021637_storage_s3 from './20261126_021637_storage_s3';
import * as migration_20261203_172141_contact_messages from './20261203_172141_contact_messages';
import * as migration_20261209_204635_sklopi_brand from './20261209_204635_sklopi_brand';
import * as migration_20261210_232822_order_messages from './20261210_232822_order_messages';
import * as migration_20261210_235411_instagram_studio from './20261210_235411_instagram_studio';
import * as migration_20261214_174643_kit_gallery_options from './20261214_174643_kit_gallery_options';
import * as migration_20261215_174152_hall_of_fame from './20261215_174152_hall_of_fame';
import * as migration_20261215_180849_kit_release_date from './20261215_180849_kit_release_date';
import * as migration_20261215_184736_order_accept_flow from './20261215_184736_order_accept_flow';
import * as migration_20261215_192828_order_link_message from './20261215_192828_order_link_message';

export const migrations = [
  {
    up: migration_20261125_212424_initial.up,
    down: migration_20261125_212424_initial.down,
    name: '20261125_212424_initial',
  },
  {
    up: migration_20261125_215641_orders_m3.up,
    down: migration_20261125_215641_orders_m3.down,
    name: '20261125_215641_orders_m3',
  },
  {
    up: migration_20261126_021637_storage_s3.up,
    down: migration_20261126_021637_storage_s3.down,
    name: '20261126_021637_storage_s3',
  },
  {
    up: migration_20261203_172141_contact_messages.up,
    down: migration_20261203_172141_contact_messages.down,
    name: '20261203_172141_contact_messages',
  },
  {
    up: migration_20261209_204635_sklopi_brand.up,
    down: migration_20261209_204635_sklopi_brand.down,
    name: '20261209_204635_sklopi_brand',
  },
  {
    up: migration_20261210_232822_order_messages.up,
    down: migration_20261210_232822_order_messages.down,
    name: '20261210_232822_order_messages',
  },
  {
    up: migration_20261210_235411_instagram_studio.up,
    down: migration_20261210_235411_instagram_studio.down,
    name: '20261210_235411_instagram_studio',
  },
  {
    up: migration_20261214_174643_kit_gallery_options.up,
    down: migration_20261214_174643_kit_gallery_options.down,
    name: '20261214_174643_kit_gallery_options',
  },
  {
    up: migration_20261215_174152_hall_of_fame.up,
    down: migration_20261215_174152_hall_of_fame.down,
    name: '20261215_174152_hall_of_fame',
  },
  {
    up: migration_20261215_180849_kit_release_date.up,
    down: migration_20261215_180849_kit_release_date.down,
    name: '20261215_180849_kit_release_date',
  },
  {
    up: migration_20261215_184736_order_accept_flow.up,
    down: migration_20261215_184736_order_accept_flow.down,
    name: '20261215_184736_order_accept_flow',
  },
  {
    up: migration_20261215_192828_order_link_message.up,
    down: migration_20261215_192828_order_link_message.down,
    name: '20261215_192828_order_link_message'
  },
];
