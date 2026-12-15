# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): 1d9a05db5e64bbb84aba980ac63d3e1f1aad390551ac657ee0bf08c43ebc3fe4
"""Todo-Listen: je gewählter Liste aus Google Notizen eine Entität."""

from __future__ import annotations

from typing import Any

from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import CONF_EMAIL, CONF_LISTS, CONF_NEW_ITEMS_TOP, DOMAIN, MANUFACTURER, NAME, VERSION
from .coordinator import NotizenManagerConfigEntry, NotizenManagerCoordinator


def device_info(entry: NotizenManagerConfigEntry) -> DeviceInfo:
    """Ein Gerät je Google-Konto."""
    return DeviceInfo(
        identifiers={(DOMAIN, entry.entry_id)},
        name=f"Google Notizen ({entry.data[CONF_EMAIL]})",
        manufacturer=MANUFACTURER,
        model=NAME,
        sw_version=VERSION,
        entry_type=DeviceEntryType.SERVICE,
        configuration_url="https://keep.google.com/",
    )


async def async_setup_entry(
    hass: HomeAssistant,
    entry: NotizenManagerConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(
        NotizenManagerTodo(coordinator, entry, list_id)
        for list_id in entry.options.get(CONF_LISTS, [])
    )


class NotizenManagerTodo(CoordinatorEntity[NotizenManagerCoordinator], TodoListEntity):
    """Eine Liste aus Google Notizen als Home-Assistant-Todo-Liste."""

    _attr_has_entity_name = True
    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.MOVE_TODO_ITEM
    )

    def __init__(
        self,
        coordinator: NotizenManagerCoordinator,
        entry: NotizenManagerConfigEntry,
        list_id: str,
    ) -> None:
        super().__init__(coordinator)
        self._list_id = list_id
        self._top = bool(entry.options.get(CONF_NEW_ITEMS_TOP, False))
        self._attr_unique_id = f"{entry.entry_id}_{list_id}"
        self._attr_device_info = device_info(entry)
        self._update_from_data()

    @property
    def _list(self):
        return (self.coordinator.data or {}).get(self._list_id)

    @property
    def available(self) -> bool:
        return super().available and self._list is not None

    def _update_from_data(self) -> None:
        keep_list = self._list
        if keep_list is None:
            self._attr_todo_items = None
            return
        self._attr_name = keep_list.title or "Liste"
        self._attr_todo_items = [
            TodoItem(
                uid=item.uid,
                summary=item.text,
                status=TodoItemStatus.COMPLETED if item.checked else TodoItemStatus.NEEDS_ACTION,
            )
            for item in keep_list.items
        ]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """ID der Liste und ihre Tags (Labels) aus Google Notizen."""
        keep_list = self._list
        names = self.coordinator.labels
        labels = (
            [names[lid].name for lid in keep_list.labels if lid in names] if keep_list else []
        )
        return {"keep_list_id": self._list_id, "labels": labels}

    @callback
    def _handle_coordinator_update(self) -> None:
        self._update_from_data()
        super()._handle_coordinator_update()

    async def async_create_todo_item(self, item: TodoItem) -> None:
        await self.coordinator.async_write(
            self.coordinator.client.add_item,
            self._list_id,
            item.summary or "",
            item.status == TodoItemStatus.COMPLETED,
            self._top,
        )

    async def async_update_todo_item(self, item: TodoItem) -> None:
        checked = None if item.status is None else item.status == TodoItemStatus.COMPLETED
        await self.coordinator.async_write(
            self.coordinator.client.update_item,
            self._list_id,
            item.uid,
            item.summary,
            checked,
        )

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        await self.coordinator.async_write(
            self.coordinator.client.delete_items, self._list_id, list(uids)
        )

    async def async_move_todo_item(self, uid: str, previous_uid: str | None = None) -> None:
        await self.coordinator.async_write(
            self.coordinator.client.move_item, self._list_id, uid, previous_uid
        )
