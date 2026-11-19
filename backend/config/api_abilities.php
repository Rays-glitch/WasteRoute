<?php

return [
    'roles' => [
        'household' => [
            'profile:read',
            'auth:logout',
            'household:read',
            'household:update',
            'collection-schedules:read-local',
            'waste-reports:create',
            'waste-reports:read-own',
            'mrfs:read-active',
            'game:play',
        ],
        'menro' => [
            'profile:read',
            'auth:logout',
            'menro:dashboard:read',
            'collectors:read',
            'collection-schedules:read',
            'collection-schedules:create',
            'collection-schedules:update',
            'collection-schedules:delete',
            'waste-reports:read-all',
            'waste-reports:review',
            'mrfs:read-all',
            'mrfs:create',
            'mrfs:update',
            'mrfs:delete',
        ],
        'collector' => [
            'profile:read',
            'auth:logout',
            'collector:dashboard:read',
            'collection-schedules:read-assigned',
            'collection-schedules:share-location',
            'collection-schedules:complete-assigned',
        ],
    ],
];
