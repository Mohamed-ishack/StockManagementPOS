package com.business.stock.mapper;

import com.business.stock.dto.AuthDto;
import com.business.stock.dto.UserDTO;
import com.business.stock.entity.Permission;
import com.business.stock.entity.Role;
import com.business.stock.entity.User;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class UserMapper {

    public AuthDto.UserResponse toUserResponse(User user) {
        if (user == null) {
            return null;
        }

        Set<String> roles = user.getRoles() != null
                ? user.getRoles().stream().map(Role::getName).collect(Collectors.toSet())
                : Collections.emptySet();

        Set<String> permissions = user.getRoles() != null
                ? user.getRoles().stream()
                    .filter(role -> role.getPermissions() != null)
                    .flatMap(role -> role.getPermissions().stream())
                    .map(Permission::getName)
                    .collect(Collectors.toSet())
                : Collections.emptySet();

        return AuthDto.UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phoneNumber(user.getPhoneNumber())
                .active(user.getActive())
                .superAdmin(user.getSuperAdmin())
                .roles(roles)
                .permissions(permissions)
                .build();
    }

    public UserDTO.Response toUserDtoResponse(User user) {
        if (user == null) {
            return null;
        }

        Set<String> roles = user.getRoles() != null
                ? user.getRoles().stream().map(Role::getName).collect(Collectors.toSet())
                : Collections.emptySet();

        Set<UserDTO.RoleResponse> roleDetails = user.getRoles() != null
                ? user.getRoles().stream().map(this::toRoleResponse).collect(Collectors.toSet())
                : Collections.emptySet();

        return UserDTO.Response.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phoneNumber(user.getPhoneNumber())
                .active(user.getActive())
                .superAdmin(user.getSuperAdmin())
                .roles(roles)
                .roleDetails(roleDetails)
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    public UserDTO.RoleResponse toRoleResponse(Role role) {
        if (role == null) {
            return null;
        }
        return UserDTO.RoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .displayName(role.getDisplayName())
                .description(role.getDescription())
                .system(role.getSystem())
                .build();
    }
}
