<?php
/**
 * Plugin Name: BeyondZasya revalidate
 * Description: Tells the Next.js site to refresh a post, vrat katha or page as soon as it is saved, trashed or unpublished.
 *
 * Install: copy this file to wp-content/mu-plugins/ (must-use plugins load automatically), then add to wp-config.php:
 *
 *   define( 'BZ_REVALIDATE_URL', 'https://beyond-zasya-nextjs.vercel.app/api/revalidate/' );
 *   define( 'BZ_REVALIDATE_SECRET', '...' ); // the same value as REVALIDATE_SECRET in the Next.js env
 *
 * The URL is the Next.js site (today the Vercel deployment above), never the WordPress site itself: WordPress has
 * no /api/revalidate/ and answers 404, so nothing would refresh. The trailing slash is required: the Next.js site
 * uses trailingSlash: true, so without it the call is answered with a 308 redirect.
 *
 * Without both constants it does nothing. Calls are sent after the response, so saving in wp-admin is not slowed
 * down; a failed call is logged (error_log) and the page still refreshes on its normal timer (lists within 15
 * minutes, a single post within an hour).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Post types the Next.js site renders, and the type name its /api/revalidate expects. */
function bz_revalidate_types() {
	return array(
		'post'       => 'post',
		'vrat-katha' => 'vrat-katha',
		'page'       => 'page',
	);
}

/** Calls queued during this request, by post id (several hooks can fire for one save). */
function bz_revalidate_queue( $post_id = null, $payload = null ) {
	static $queue = array();
	if ( null !== $post_id ) {
		$queue[ $post_id ] = $payload;
	}
	return $queue;
}

/** WordPress appends "__trashed" to the slug of a trashed post. */
function bz_revalidate_clean_slug( $slug ) {
	return preg_replace( '/__trashed(-\d+)?$/', '', (string) $slug );
}

/**
 * Queues a call when a published item changes: saved while published, just published, or taken down
 * (unpublished, made private, trashed).
 *
 * @param int          $post_id     Post id.
 * @param WP_Post      $post        The post after the change.
 * @param WP_Post|null $post_before The post before the change (null for a new post).
 */
function bz_revalidate_on_change( $post_id, $post, $post_before = null ) {
	if ( ! defined( 'BZ_REVALIDATE_URL' ) || ! defined( 'BZ_REVALIDATE_SECRET' ) ) {
		return;
	}
	if ( ! $post instanceof WP_Post || wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
		return;
	}
	$types = bz_revalidate_types();
	if ( ! isset( $types[ $post->post_type ] ) ) {
		return;
	}

	$is_published  = 'publish' === $post->post_status;
	$was_published = $post_before instanceof WP_Post && 'publish' === $post_before->post_status;
	if ( ! $is_published && ! $was_published ) {
		return; // Drafts and scheduled posts are not on the site.
	}

	$slug     = bz_revalidate_clean_slug( $post->post_name );
	$old_slug = $post_before instanceof WP_Post ? bz_revalidate_clean_slug( $post_before->post_name ) : '';
	// The public permalink: the current one, or the one it had while it was published.
	$link = get_permalink( $is_published ? $post : $post_before );

	$payload = array(
		'type' => $types[ $post->post_type ],
		'slug' => '' !== $slug ? $slug : $old_slug,
		'link' => $link ? $link : '',
	);
	if ( '' !== $old_slug && $old_slug !== $payload['slug'] ) {
		$payload['old_slug'] = $old_slug;
	}
	if ( '' === $payload['slug'] ) {
		return;
	}
	bz_revalidate_queue( $post_id, $payload );
}

// After the post, its terms and meta are saved (WordPress 5.6+). Also fires when a post is trashed.
add_action(
	'wp_after_insert_post',
	function ( $post_id, $post, $update, $post_before ) {
		bz_revalidate_on_change( $post_id, $post, $post_before );
	},
	10,
	4
);

// Permanent delete of a published item (e.g. with EMPTY_TRASH_DAYS = 0).
add_action(
	'before_delete_post',
	function ( $post_id, $post = null ) {
		$post = $post instanceof WP_Post ? $post : get_post( $post_id );
		if ( $post instanceof WP_Post && 'publish' === $post->post_status ) {
			$gone              = clone $post;
			$gone->post_status = 'trash';
			bz_revalidate_on_change( $post_id, $gone, $post );
		}
	},
	10,
	2
);

// Send the queued calls once the response is done.
add_action(
	'shutdown',
	function () {
		$queue = bz_revalidate_queue();
		if ( empty( $queue ) ) {
			return;
		}
		if ( function_exists( 'fastcgi_finish_request' ) ) {
			fastcgi_finish_request();
		}
		foreach ( $queue as $post_id => $payload ) {
			$response = wp_remote_post(
				BZ_REVALIDATE_URL,
				array(
					'timeout' => 5,
					'headers' => array(
						'Authorization' => 'Bearer ' . BZ_REVALIDATE_SECRET,
						'Content-Type'  => 'application/json',
					),
					'body'    => wp_json_encode( $payload ),
				)
			);
			$code = is_wp_error( $response ) ? $response->get_error_message() : wp_remote_retrieve_response_code( $response );
			if ( is_wp_error( $response ) || 200 !== $code ) {
				error_log( sprintf( '[bz-revalidate] post %d (%s): %s', $post_id, $payload['slug'], $code ) );
			}
		}
	},
	PHP_INT_MAX
);
